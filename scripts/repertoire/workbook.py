# /// script
# requires-python = ">=3.10"
# dependencies = ["xlsxwriter==3.3.5"]
# ///
"""Produce a read-only reference workbook with ordinary Excel filters."""
import json
import sqlite3

import xlsxwriter

from database import DB, DEST
from metadata import url

XLSX = DEST / "Opuslin.xlsx"
NAVY, TEAL, AMBER, INK = "#172E39", "#096D65", "#965012", "#223C47"


def make_book():
    db = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    info = json.loads(db.execute("SELECT json FROM source").fetchone()[0])
    date = info["date"]
    book = xlsxwriter.Workbook(XLSX, {"constant_memory": True, "strings_to_formulas": False,
                                     "strings_to_urls": False, "tmpdir": str(DEST)})
    book.set_properties({"title": f"Opuslin 钢琴作品目录 · {date}", "author": "Opuslin",
                         "comments": "IMSLP contributors / CC BY-SA 4.0. Extracted and reorganized by Opuslin."})

    def style(color, bg, size=10, **kwargs):
        return book.add_format(dict(font_name="Calibri", font_size=size, font_color=color,
                                    bg_color=bg, valign="vcenter", **kwargs))

    banner = style("white", NAVY, 16, bold=True, indent=1)
    label = style("white", TEAL, 10, bold=True, indent=1)
    note = style("#45606A", "#E9F1F2", 10, indent=1)
    number = style(TEAL, "#E3F5EE", 13, num_format="#,##0", bold=True, align="right", indent=1)
    stripe = [style(INK, bg, indent=1) for bg in ("#FFFFFF", "#F3F7F7")]
    yes = style(TEAL, "#DDF3EA", bold=True, indent=1)
    wait = style(AMBER, "#FFF1D9", bold=True, indent=1)
    link = style(TEAL, "#EEF8F7", underline=1, indent=1)
    sheets = []

    def sheet(name, color):
        ws = book.add_worksheet(name)
        ws.hide_gridlines(2)
        ws.set_zoom(90)
        ws.set_tab_color(color)
        ws.set_default_row(20)
        return ws

    cover = sheet("总览", NAVY)

    def table(name, caption, columns, rows, freeze=2, color=TEAL):
        ws = sheet(name, color)
        last = len(columns) - 1
        ws.set_row(0, 37)
        ws.set_row(1, 26)
        ws.set_row(2, 26)
        ws.merge_range(0, 0, 0, last, f"OPUSLIN    /    {name}     ·     {date}", banner)
        ws.merge_range(1, 0, 1, last, caption, note)
        for col, (text, width) in enumerate(columns):
            ws.set_column(col, col, width)
            ws.write_string(2, col, text, label)
        ws.freeze_panes(3, freeze)
        last_row = 2
        for row, values in enumerate(rows, 3):
            last_row = row
            base = stripe[row % 2]
            for col, value in enumerate(values):
                if value is None or value == "":
                    ws.write_blank(row, col, None, base)
                elif isinstance(value, int):
                    ws.write_number(row, col, value, base)
                elif isinstance(value, str) and value.startswith("https://imslp.org/wiki/"):
                    if ws.write_url(row, col, value, link, "IMSLP ↗") != 0:
                        raise ValueError(f"Link too long in {name} at {row}")
                else:
                    fmt = yes if value in ("优先核查", "目录有谱") else wait if value in (
                        "未见单独谱目", "另核条款", "计数差异", "多页待核", "同名待核") else base
                    ws.write_string(row, col, str(value), fmt)
        ws.autofilter(2, 0, last_row, last)
        sheets.append((name, last_row - 2, caption))
        print(name, last_row - 2, flush=True)

    table("重点分曲", "前排是未见单独谱目的分曲。核查整谱、别名与版本后再补谱。", [
        ("系列", 38), ("目录状态", 20), ("作品号", 16), ("序号", 10), ("分曲或乐章", 52),
        ("核查建议", 86), ("Opuslin 谱目 ID", 43), ("来源", 15), ("页面 ID", 14)],
        db.execute("""SELECT series,status,catalogue,position,section,CASE WHEN score_ids='' THEN note END,
                     score_ids,url,page_id FROM coverage LEFT JOIN review USING(page_id)
                     ORDER BY (score_ids='') DESC,series,catalogue,position"""),
        color=AMBER)
    table("优先核谱", "限独奏分类的原谱区。格式和许可均来自附件描述。相同页面可有多个附件，压缩包内容、编制和地区仍需核实。", [
        ("中文检索", 17), ("作曲家", 31), ("作品页", 53), ("格式线索", 17), ("关联谱目数", 16),
        ("许可标记", 50), ("分组", 36), ("附件说明", 46), ("文件名", 65), ("来源", 15),
        ("页面 ID", 14), ("组号", 10), ("组内序号", 13)],
        db.execute("""SELECT zh,composer,title,format_hint,local_count,license,heading,description,filename,
                      url,page_id,group_no,item_no FROM candidates ORDER BY local_count>0,zh='',composer,title"""))

    def work_rows(solo):
        for w in db.execute("SELECT * FROM catalog WHERE solo=? ORDER BY zh='',composer,title", (solo,)):
            formats = " · ".join(t for t, enabled in (("MusicXML", w["has_xml"]), ("LilyPond", w["has_ly"])) if enabled)
            yield (w["zh"], w["composer"], w["title"], w["catalogue"], w["key"], w["local_count"],
                   w["url"], w["page_id"], w["categories"], w["page_type"], w["movement_header"],
                   w["section_count"], w["style"], w["composed"], w["published"], w["instrumentation"],
                   w["aliases"], formats, "优先核查" if w["open_format"] and solo else "", w["pdf_labels"])

    for solo, title, message in [(1, "钢琴独奏", "For piano 分类全部页面。含曲集、教材和当代作品，可按页面类型、作者、作品号筛选。"),
                                 (0, "扩展目录", "不重复列出已在独奏表内的页面。改编、联弹、多钢琴、键盘和乐队等分类可在全部分类列筛选。")]:
        table(title, message + "  关联谱目数为候选数，0 表示暂未关联。", [
            ("中文检索", 17), ("作曲家", 32), ("作品页", 53), ("作品号", 24), ("调性", 16), ("关联谱目数", 16),
            ("来源", 15), ("页面 ID", 14), ("全部分类", 48), ("页面类型", 19), ("分曲说明", 26), ("解析分条", 14),
            ("风格", 20), ("创作时间", 20), ("初版时间", 20), ("原编制", 35), ("其他标题", 54),
            ("原谱区格式线索", 21), ("独奏许可初筛", 18), ("原谱区许可初筛 PDF 数", 27)], work_rows(solo))

    table("数字附件", "全部 MusicXML 和 LilyPond 线索。先看附件所属分组和原编制，原谱区也可能为管弦乐或其他乐器。", [
        ("中文检索", 17), ("作曲家", 30), ("作品页", 48), ("原编制", 28), ("附件区域", 22), ("分组", 52),
        ("格式线索", 17), ("许可标记", 51), ("附件说明", 43), ("文件名", 66), ("来源", 15),
        ("页面 ID", 14), ("组号", 10), ("组内序号", 13)],
        db.execute("""SELECT d.zh,composer,w.title,w.instrumentation,role,heading,format_hint,license,description,
                     filename,d.url,page_id,group_no,item_no FROM files f JOIN works w USING(page_id)
                     JOIN details d USING(page_id) WHERE format_hint LIKE '%MusicXML%' OR format_hint LIKE '%LilyPond%'
                     ORDER BY d.solo DESC,composer,w.title,group_no,item_no"""))
    table("曲库对照", "每个 Opuslin 古典谱目一行。编号、曲集和同名线索只关联至作品页，不能说明整部作品已齐。", [
        ("库内作者", 23), ("库内谱目", 48), ("对照方式", 16), ("依据", 32), ("库内曲集", 40),
        ("页面 ID", 14), ("IMSLP 作品页", 53), ("来源", 15), ("Opuslin 谱目 ID", 44), ("格式", 12), ("其他候选 ID", 40)],
        db.execute("""SELECT p.composer,score,basis,evidence,collection,page_id,w.title,d.url,score_id,format,alternatives
                   FROM pianora p LEFT JOIN works w USING(page_id) LEFT JOIN details d USING(page_id)
                   ORDER BY p.composer,collection,score"""))
    table("分曲索引", "仅收录来源页中有序列出的项目，可能含作品集条目和子章节。顺序是页面出现次序。", [
        ("页面 ID", 14), ("作曲家", 32), ("作品页", 52), ("顺序", 10), ("层级", 10), ("原编号", 12),
        ("分曲或章节", 68), ("原条目 ID", 18)], db.execute("""
            SELECT page_id,composer,w.title,position,level,number,s.title,subitem_id FROM sections s
            JOIN works w USING(page_id) ORDER BY composer,w.title,page_id,position"""))
    table("分类核验", "同一页能属于多个分类，表内页数不能直接相加。网站计数与实际取回数量分列。", [
        ("编制", 23), ("IMSLP 分类", 43), ("取回页数", 15), ("接口计数", 15), ("核验", 15), ("分类页", 15)],
        ((family, name, n, total, "一致" if n == total else "计数差异", url("Category:" + name))
         for name, family, n, total in db.execute("SELECT name,family,pages,counter FROM categories ORDER BY pages DESC")))
    cover.set_column("A:A", 24)
    cover.set_column("B:B", 18)
    cover.set_column("C:C", 105)
    cover.set_row(0, 47)
    cover.merge_range("A1:C1", "OPUSLIN     /     钢琴作品目录", banner)
    cover.merge_range("A2:C2", f"{date}    ·    IMSLP 公开目录    /    Opuslin 公开古典谱目    /    仅含元数据", note)
    summary = [
        ("去重页面", info["totals"]["works"], "按 IMSLP 页面 ID 去重。一个页面可能是单曲、曲集、教材或某种编制。"),
        ("分曲与章节", info["totals"]["sections"], "来源有明确列表的部分。单独建页的分曲可能也出现在曲集下。"),
        ("谱件记录", info["totals"]["files"], "详表在 SQLite 的 files 表，含同页其他乐器的谱件。数字附件和 PDF 的许可分别计算。"),
        ("关联谱目", db.execute("SELECT count(page_id) FROM pianora").fetchone()[0], "仅按公开目录的曲名、作者与作品号关联。没有验证音符、演奏或乐章完整性。"),
        ("待查分曲", db.execute("SELECT count(*) FROM coverage WHERE score_ids=''").fetchone()[0], "仅针对选定系列。先核查曲库是否有整谱或其他版本。"),
    ]
    for idx, entries in [(3, summary), (10, sheets)]:
        for col, text in enumerate(("统计口径" if idx == 3 else "点击进入", "数量" if idx == 3 else "表内行数", "说明")):
            cover.write(idx, col, text, label)
        for i, (name, total, caption) in enumerate(entries, idx + 1):
            cover.set_row(i, 32)
            if idx == 10:
                cover.write_url(i, 0, "internal:'" + name + "'!A1", link, name)
            else:
                cover.write(i, 0, name, stripe[i % 2])
            cover.write_number(i, 1, total, number)
            cover.write(i, 2, caption, book.add_format({"text_wrap": True, "valign": "vcenter", "font_size": 10,
                                                   "font_color": INK, "indent": 1, "bg_color": "#F3F7F7" if i % 2 else "white"}))
    footer = 12 + len(sheets)
    cover.write_url(footer, 0, "https://imslp.org/wiki/Category:For_piano", link, "IMSLP contributors ↗")
    cover.write_url(footer, 1, info["license"], link, "CC BY-SA 4.0 ↗")
    cover.write(footer, 2, "Opuslin 整理、清洗和关联页面元数据。作品、版本和录音的权利分别核验。", note)
    book.close()
    db.close()


if __name__ == "__main__":
    make_book()
