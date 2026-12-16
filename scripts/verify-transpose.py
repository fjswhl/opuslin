"""Browser acceptance for score transposition. No sign-in or writes to remote libraries.

uv run --with playwright --with mido --with pymupdf python scripts/verify-transpose.py URL OUTPUT
Checks signed pitch deltas, performance timing, pedal, range, key changes, non-destructive
imports, repeat expansion, cursor, print glyphs and link/preference isolation.
"""
import io
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
import zipfile

import mido
import pymupdf
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_language, choose_option, midi_download, reveal

base = sys.argv[1].rstrip("/")
out = Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
report = {"url": base, "screens": [], "exports": {}, "errors": []}
desktop = dict(width=1440, height=920)
phone = dict(width=390, height=844)
work = "chopin_op9_2"
pref = "opuslin.key.catalog:" + work


def shot(name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=out/(name+".png"), animations="disabled")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    assert page.evaluate("""[...document.querySelectorAll('.key-panel')].every(
        el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().left>=-1)""")
    report["screens"].append(name)
    print(name, flush=True)


def button(label):
    return page.get_by_role('button', name=label, exact=True)


def download(control, filename):
    with page.expect_download(timeout=90000) as result:
        control.click()
    path = out/filename
    result.value.save_as(path)
    return path


def take(label):
    path = download(midi_download(page), label+".mid")
    midi = mido.MidiFile(path)
    t = 0
    notes, controls, keys = [], [], []
    for event in mido.merge_tracks(midi.tracks):
        t += event.time
        if event.type in ("note_on", "note_off"):
            notes.append((t, event.type, event.channel, event.note, event.velocity))
        if event.type == "control_change":
            controls.append((t, event.channel, event.control, event.value))
        if event.type == "key_signature":
            keys.append(event.key)
    assert notes
    report["exports"][label] = dict(events=len(notes), controls=len(controls), keys=keys)
    return sorted(notes), controls, keys


def compare(before, after, delta):
    notes, cc, keys = after
    expected = sorted((t, kind, ch, pitch+delta, vel) for t, kind, ch, pitch, vel in before[0])
    assert expected == notes, (len(expected), len(notes), next(((a,b) for a,b in zip(expected,notes) if a!=b), None))
    assert cc == before[1], (len(before[1]),len(cc))
    print("Matched", len(notes), "note events and", len(cc), "controllers", delta, keys)


def wait_current():
    page.locator(".key-trigger:enabled").wait_for(state="attached", timeout=120000)
    page.locator(".follow-system").first.wait_for(timeout=90000)


def apply(control=None):
    (control or page.locator("#applyKey")).click()
    page.wait_for_function("!document.querySelector('.key-panel') || document.querySelector('.key-panel [role=alert]')", timeout=90000)
    assert not page.locator('.key-panel [role=alert]').count(), page.locator('.key-panel').inner_text()
    wait_current()


def change(n):
    page.locator(".key-trigger").click()
    choose_option(page.locator("#targetKey"), n)
    apply()


def import_file(name, data):
    page.goto(base+"/#library", wait_until="domcontentloaded")
    page.locator("main > input[type=file]").set_input_files(
        dict(name=name, mimeType='application/octet-stream', buffer=data))
    page.wait_for_url("**/#editor")
    wait_current()
    print("Opened", name)


def source(data):
    link = page.locator("#sourceDownload")
    reveal(link)
    assert download(link, 'original-'+link.get_attribute('download')).read_bytes() == data


def track(value):
    picker = page.locator("#listeningVersion")
    if picker.count() and picker.get_attribute("data-value") != value:
        choose_option(picker,value)
    if picker.count():
        expect(picker).to_have_attribute("data-value",value)


def print_score(label, paper="A4"):
    page.locator(".key-export").click()
    page.locator(".key-row").filter(has_text="PDF").click()
    if paper != "A4":
        choose_option(page.locator('.key-paper .choice-trigger'), paper)
    page.locator(".key-print img").wait_for(timeout=60000)
    shot(label+"-print")
    pdf = download(button("下载 PDF"), label+".pdf")
    with pymupdf.open(pdf) as doc:
        assert len(doc) > 0
        for i, sheet in enumerate(doc):
            assert round(sheet.rect.width) == (595 if paper=="A4" else 612)
            image = sheet.get_pixmap(colorspace=pymupdf.csGRAY)
            image.save(out/f"{label}-{i+1}.png")
            assert sum(p<150 for p in image.samples[50*image.width:-50*image.width]) > 250
        report[label+"Pages"] = len(doc)
    page.evaluate("""window.print=()=>{window.printed=document.querySelectorAll('.opuslin-paper img').length;
        window.dispatchEvent(new Event('afterprint'))}""")
    button("打印").click()
    page.wait_for_function("window.printed > 0",timeout=60000)
    assert page.evaluate("window.printed") == report[label+"Pages"]
    page.evaluate("delete window.print;delete window.printed")
    page.keyboard.press("Escape")


def public():
    page.goto(base+"/#listen/"+work+"/v1", wait_until="domcontentloaded")
    page.set_viewport_size(dict(width=320,height=720))
    page.locator(".record-key").wait_for()
    shot("record-mobile")
    page.set_viewport_size(desktop)
    page.locator(".record-key").press("Enter")
    shot("record")
    button("打开作品并移调").click()
    wait_current()
    expect(page.locator("#targetKey")).to_contain_text("E♭")
    expect(page.locator("#playBtn")).to_be_enabled(timeout=90000)
    page.keyboard.press("Escape")
    expect(page.locator(".key-trigger")).to_be_focused()
    expect(page.locator("#listeningVersion")).to_have_attribute("data-value","virtuosonet")
    first = take("performance")
    assert first[1]
    page.locator('[data-seek-bar="2"]').first.click()
    expect(page.locator(".follow-highlight")).to_have_attribute("data-bar","2")
    cursor = float(page.locator('#seekSlider').input_value())
    page.locator(".key-trigger").press("Enter")
    button("降低半音").press("Space")
    expect(page.locator("#targetKey")).to_have_attribute("data-value","-1")
    page.locator(".key-suggestions button").first.press("Enter")
    expect(page.locator("#targetKey")).to_have_attribute("data-value","-3")
    shot("desktop")
    apply()
    expect(page.locator(".follow-highlight")).to_have_attribute("data-bar","2")
    assert abs(float(page.locator('#seekSlider').input_value())-cursor) < .15
    expect(page.locator(".key-badge")).to_contain_text("C 大调")
    expect(page.locator("#listeningVersion")).to_have_attribute("data-value","virtuosonet")
    shot("transposed")
    shifted = take("performance-C")
    compare(first, shifted, -3)
    assert shifted[2][0]=="C"
    track("score")
    score = take("score-C")
    assert score[2][0]=="C"
    page.locator(".key-export").click()
    shot("export")
    xml = ET.parse(download(button("下载 MusicXML"),"nocturne.musicxml"))
    assert xml.findtext(".//fifths")=="0"
    page.locator(".key-row").filter(has_text="分享调性链接").click()
    share = page.get_by_role("textbox",name="调性链接").input_value()
    assert share == base+"/#key/"+work+"/-3"
    shot("share")
    page.keyboard.press("Escape")
    print_score("nocturne")
    page.locator(".stand-link").first.click()
    page.locator(".stand-system image").first.wait_for(timeout=60000)
    shot("stand")
    page.locator(".stand-page header > button").click()
    wait_current()
    expect(page.locator(".key-badge")).to_contain_text("C 大调")
    assert page.evaluate("localStorage.getItem('"+pref+"')")=="-3"
    page.reload(wait_until="domcontentloaded")
    wait_current()
    expect(page.locator(".key-badge")).to_contain_text("C 大调")
    page.set_viewport_size(phone)
    page.locator(".key-badge").tap()
    shot("phone")
    page.locator("#targetKey").tap()
    page.get_by_role("listbox").locator('[data-value="2"]').tap()
    shot("phone-pending")
    apply()
    expect(page.locator(".key-badge")).to_contain_text("F 大调")
    page.goto(share)
    expect(page.locator(".key-badge")).to_contain_text("C 大调",timeout=90000)
    assert page.evaluate("localStorage.getItem('"+pref+"')")=="2"
    page.set_viewport_size(desktop)
    track("score")
    page.locator("#playBtn").click()
    expect(page.locator(".player")).to_have_attribute("data-playing","true")
    page.locator(".key-trigger").click()
    apply(button("恢复原调"))
    expect(page.locator(".player")).to_have_attribute("data-playing","true")
    expect(page.locator("#listeningVersion")).to_have_attribute("data-value","score")
    page.locator("#stopBtn").click()
    compare(take("score"), score, -3)
    assert not page.evaluate("localStorage.getItem('"+pref+"')")
    page.goto("about:blank")
    page.goto(share,wait_until="domcontentloaded")
    expect(page.locator(".key-badge")).to_contain_text("C 大调",timeout=90000)
    assert not page.evaluate("localStorage.getItem('"+pref+"')")
    choose_language(page,"en")
    for w,h in [(1024,768),(320,720),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.locator(".key-trigger:visible, .key-badge:visible").first.tap()
        page.locator(".key-panel").wait_for()
        shot("english-"+str(w))
        page.keyboard.press("Escape")
    page.set_viewport_size(desktop)
    choose_language(page,"zh-CN")




def musicxml():
    notes = ''
    for i, name in enumerate("CDEFGABC"):
        if i==4:
            notes += '</measure><measure number="2"><attributes><key><fifths>1</fifths><mode>major</mode></key></attributes>'
        alter = "<alter>1</alter>" if name=='F' else ""
        accidental = "<accidental>sharp</accidental>" if alter else ""
        notes += f"<note><pitch><step>{name}</step>{alter}<octave>{5 if i==7 else 4}</octave></pitch><duration>1</duration><type>quarter</type>{accidental}</note>"
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0"><work><work-title>Spring</work-title></work>
<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>1</divisions>
<key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time>
<clef><sign>G</sign><line>2</line></clef></attributes>
<harmony><root><root-step>C</root-step></root><kind>major</kind><bass><bass-step>E</bass-step></bass></harmony>
{notes}</measure></part></score-partwise>""".encode()


def private():
    posts = []
    page.on("request",lambda req:posts.append(req.url) if req.method=="POST" and "/api/library" in req.url else None)
    data = musicxml()
    import_file("Spring.musicxml",data)
    track("score")
    original = take("spring")
    change(2)
    expect(page.locator(".key-badge")).to_contain_text("D 大调")
    compare(original,take("spring-D"),2)
    page.locator(".key-export").click()
    expect(page.locator(".key-row")).to_have_count(3)
    expect(page.locator(".key-panel")).not_to_contain_text("分享调性链接")
    shot("private")
    xml_path = download(button("下载 MusicXML"),"spring-D.musicxml")
    xml = ET.parse(xml_path)
    assert [n.text for n in xml.findall(".//fifths")]==["2","3"]
    assert xml.findtext(".//root-step")=="D" and xml.findtext(".//bass-step")=="F"
    assert xml.findtext(".//bass-alter")=="1"
    assert [p.text for p in xml.findall(".//pitch/step")]==list("DEFGABCD")
    assert xml.findall(".//pitch/alter")[1].text=="1"
    page.keyboard.press("Escape")
    page.locator("#playBtn:enabled").wait_for(timeout=60000)
    page.locator("#playBtn").click()
    page.locator('.playback-keyboard [data-hand][data-pitch="62"]').wait_for()
    page.locator("#stopBtn").click()
    print_score("spring","Letter")
    source(data)
    import_file("RoundTrip.musicxml",xml_path.read_bytes())
    track("score")
    compare(original,take("round-trip"),2)
    compressed = io.BytesIO()
    with zipfile.ZipFile(compressed,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr("META-INF/container.xml",'<container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>')
        z.writestr("score.xml",data)
    import_file("Spring.mxl",compressed.getvalue())
    track("score")
    change(-2)
    compare(original,take("spring-Bb"),-2)
    source(compressed.getvalue())
    midi = mido.MidiFile()
    staff = midi.add_track()
    staff.append(mido.MetaMessage("key_signature",key="Am"))
    for i, pitch in enumerate([57,59,60,62,64,67,65,64,60,59,57,21]):
        staff.append(mido.Message("note_on",note=pitch,velocity=70+i))
        staff.append(mido.Message("note_off",note=pitch,time=480))
    stream = io.BytesIO()
    midi.save(file=stream)
    import_file('Waltz.mid',stream.getvalue())
    track("score")
    minor = take("waltz")
    page.locator(".key-trigger").click()
    expect(button("降低半音")).to_be_disabled()
    expect(page.locator("#targetKey")).to_contain_text("A")
    expect(page.locator("[data-clip=arranged]")).to_contain_text("A 小调")
    shot("limit")
    button("升高半音").click()
    button("升高半音").click()
    apply()
    expect(page.locator(".key-badge")).to_contain_text("B 小调")
    moved = take("waltz-Bm")
    assert moved[2]==["Bm"]
    compare(minor,moved,2)
    page.locator(".key-export").click()
    mx = ET.parse(download(button("下载 MusicXML"),"waltz.musicxml"))
    assert mx.findtext(".//fifths")=="2" and mx.findtext(".//mode")=="minor"
    page.keyboard.press("Escape")
    source(stream.getvalue())
    ly = br'''\version "2.24.3"
\header { title = "Evening" }
theme = \relative c' { \key c \major \repeat volta 2 { c4 d e f | g a b c | } }
\score { \new Staff \theme \layout {} \midi {} }'''
    import_file("Evening.ly",ly)
    track("score")
    repeated = take("evening")
    assert len(repeated[0])==32
    change(2)
    compare(repeated,take("evening-D"),2)
    change(-2)
    compare(repeated,take("evening-Bb"),-2)
    source(ly)
    shot("repeat")
    # A failed engraving cannot replace the playing score. This source
    # deliberately requires a microtone, unsupported by integer key changes.
    micro = data.replace(b"<alter>1</alter>",b"<alter>0.5</alter>").replace(b">sharp<",b">quarter-sharp<")
    import_file("Micro.musicxml",micro)
    track("score")
    before = take("micro")
    page.locator(".key-trigger").click()
    button("升高半音").click()
    page.locator("#applyKey").click()
    expect(page.locator(".key-panel [role=alert]")).to_contain_text("已保留当前调性")
    shot("recovery")
    page.keyboard.press("Escape")
    compare(before,take("micro-original"),0)
    source(micro)
    assert not posts,posts
    report["libraryUploads"] = len(posts)




def studio(arranged=False):
    """Generate a new performance and read the actual exported notes."""
    from urllib.parse import urlsplit
    assert urlsplit(base).hostname in ("127.0.0.1", "localhost")
    import_file("Recital.musicxml",musicxml())
    if arranged:
        mode_panel("minor")
        apply()
    else:
        change(2)
    page.locator("#renderBtn").click()
    page.wait_for_url("**/#studio",timeout=120000)
    page.locator(".studio-session .follow-system").first.wait_for(timeout=60000)
    shot("new-take")
    button("音色与导出").click()
    notes = mido.MidiFile(download(page.locator("#dlMidiBtn"),"new-take.mid"))
    pitches = [m.note for m in notes if m.type=="note_on" and m.velocity]
    expected = [60,62,63,66,67,69,70,72] if arranged else [62,64,66,68,69,71,73,74]
    assert pitches == expected, pitches
    report["newTakePitches"] = pitches


def library(arranged=False):
    """Optional local Worker and ephemeral sessions from scripts/ci-accounts.sh."""
    import os
    from urllib.parse import urlsplit
    if urlsplit(base).hostname not in ("127.0.0.1", "localhost"):
        raise ValueError("Library fixtures require a local Vite server")
    worker = "http://127.0.0.1:8791"
    sessions = json.loads((Path(os.environ["PIANORA_TEST_DIR"])/"sessions.json").read_text())
    stub = """export const ClerkProvider=({children})=>children;
    export const ClerkFailed=()=>null,SignIn=()=>'Local sign in';
    const getToken=async()=>localStorage.getItem('fixtureUser');
    export const useAuth=()=>({isLoaded:true,userId:localStorage.getItem('fixtureUser'),getToken});
    export const useClerk=()=>({}),useUser=()=>({user:{fullName:'Pianist'}});"""
    reject = False
    def forward(route):
        nonlocal reject
        req = route.request
        url = urlsplit(req.url)
        if reject and req.method == "POST":
            reject = False
            return route.fulfill(status=429, json={"error":"Please try again"})
        user = req.headers.get("authorization","").removeprefix("Bearer ")
        headers = {"Origin": worker}
        if user in ("owner","other"):
            headers["Authorization"] = "Bearer "+sessions[user]
        if "content-type" in req.headers:
            headers["Content-Type"] = req.headers["content-type"]
        response = page.context.request.fetch(worker+url.path,method=req.method,headers=headers,
            data=req.post_data_buffer,max_redirects=0)
        route.fulfill(response=response)
    page.route("**/@clerk_react.js*",lambda r:r.fulfill(content_type="application/javascript",body=stub))
    for path in ("/api/account/options","/api/library","/api/library/**"):
        page.route(base+path,forward)
    data = musicxml()
    import_file("Practice.musicxml",data)
    expected = "C 自然小调" if arranged else "D 大调"
    if arranged:
        mode_panel("minor")
        apply()
    else:
        change(2)
    page.locator(".key-trigger").click()
    button("保存版本").click()
    button("暂不登录").wait_for()
    shot("login")
    button("暂不登录").click()
    page.keyboard.press("Escape")
    page.evaluate("localStorage.setItem('fixtureUser','owner')")
    page.locator(".key-trigger").click()
    button("保存版本").click()
    name = "Spring in C minor" if arranged else "Spring in D"
    page.locator("#versionName").fill(name)
    shot("save")
    reject = True
    button("保存版本").click()
    expect(page.locator(".key-panel [role=alert]")).to_contain_text("频繁")
    button("保存版本").click()
    row = page.locator(".key-row").filter(has_text=name)
    expect(row).to_have_count(1)
    shot("saved")
    button("另存当前调性").click()
    page.locator("#versionName").fill(name)
    button("保存版本").click()
    expect(row).to_have_count(1)
    apply(page.locator(".key-row").filter(has_text="原始乐谱"))
    expect(page.locator(".key-badge")).to_have_attribute("data-active","false")
    page.locator(".key-trigger").click()
    button("我的版本").click()
    apply(row)
    expect(page.locator(".key-badge")).to_contain_text(expected)
    page.evaluate("localStorage.clear();localStorage.setItem('fixtureUser','owner')")
    page.goto(base+"/#profile")
    page.reload(wait_until='domcontentloaded')
    entry = page.locator(".collection-list li").filter(has_text=name)
    expect(entry).to_have_count(1,timeout=30000)
    expect(entry).to_contain_text("调性版本")
    shot("library")
    entry.locator(".work-open").click()
    wait_current()
    expect(page.locator(".key-badge")).to_contain_text(expected)
    if arranged:
        mode_panel()
        page.locator("#modeMore").click()
        expect(button("智能改编")).to_have_attribute("aria-pressed","true")
        page.keyboard.press("Escape")
    source(data)
    page.evaluate("localStorage.clear();localStorage.setItem('fixtureUser','other')")
    page.reload(wait_until='domcontentloaded')
    import_file("Practice.musicxml",data)
    page.set_viewport_size(phone)
    page.locator(".key-badge").tap()
    button("我的版本").tap()
    expect(page.locator(".key-panel")).to_contain_text("移调后可保存第一个版本")
    expect(row).to_have_count(0)
    shot("separate-account")


def mode_panel(target_mode=None):
    page.locator(".key-trigger").click()
    picker = page.locator("#targetMode")
    expect(picker).to_be_visible()
    if target_mode and picker.get_attribute("data-value") != target_mode:
        choose_option(picker, target_mode)


def mode_midi():
    def attacks(name):
        return [p for _,kind,_,p,v in take(name)[0] if kind=="note_on" and v]

    def scale_file(key="C", notes=(60,62,64,65,67,69,71,72,71,69,67,65,64,62,60)):
        midi = mido.MidiFile()
        staff = midi.add_track()
        if key:
            staff.append(mido.MetaMessage("key_signature",key=key))
        for pitch in notes:
            staff.append(mido.Message("note_on",note=pitch,velocity=84))
            staff.append(mido.Message("note_off",note=pitch,time=480))
        stream = io.BytesIO()
        midi.save(file=stream)
        return stream.getvalue()

    data = scale_file()
    import_file("Study.mid",data)
    track("score")
    source(data)
    expect(page.locator("#playBtn")).to_be_enabled(timeout=90000)
    # Observe actual scheduled notes and whether the preview audio bus is still connected.
    page.evaluate("""() => {
      const connect = AudioNode.prototype.connect;
      const disconnect = AudioNode.prototype.disconnect;
      const start = AudioBufferSourceNode.prototype.start;
      window.buses = new Set();
      window.clips = [];
      AudioNode.prototype.connect = function(dest,...args) {
        if (dest === this.context.destination && this instanceof GainNode) buses.add(this);
        return connect.call(this,dest,...args);
      }
      AudioNode.prototype.disconnect = function(...args) {
        buses.delete(this); return disconnect.call(this,...args);
      }
      AudioBufferSourceNode.prototype.start = function(...args) {
        clips.push([this.playbackRate.value,this.buffer?.length]);
        return start.call(this,...args);
      }
    }""")
    mode_panel()
    expect(page.locator("#targetKey")).to_have_attribute("data-value","0")
    expect(page.locator("#targetMode")).to_have_attribute("data-value","major")
    cursor = float(page.locator("#seekSlider").input_value())
    def play(clip):
        page.evaluate("clips.length=0")
        control = page.locator('[data-clip="'+clip+'"]')
        control.press("Enter")
        page.wait_for_function("clips.length>=10 && buses.size===1")
        expect(control).to_have_attribute("aria-pressed","true")
        return page.evaluate("clips.slice()")
    # Audition pure semitone transposition first.
    choose_option(page.locator("#targetKey"), 2)
    orig_step = play("original")
    shifted_step = play("arranged")
    assert len(orig_step)==len(shifted_step) and orig_step[0]!=shifted_step[0], (orig_step, shifted_step)
    choose_option(page.locator("#targetKey"), 0)
    choose_option(page.locator("#targetMode"), "minor")
    a = play("original")
    b = play("arranged")
    assert len(a)==len(b) and a[0]==b[0] and a[2]!=b[2], (a,b)
    shot("preview-playing")
    page.keyboard.press("Escape")
    page.wait_for_function("buses.size===0")
    expect(page.locator(".key-trigger")).to_be_focused()
    assert abs(float(page.locator("#seekSlider").input_value())-cursor)<.1
    assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('opuslin.key.file:'))")
    report["preview"] = dict(original=a, arranged=b, transposed=shifted_step, stopped=True)
    scales = {
        "minor":[0,2,3,5,7,8,10], "harmonic":[0,2,3,5,7,8,11], "melodic":[0,2,3,5,7,9,11],
        "dorian":[0,2,3,5,7,9,10], "lydian":[0,2,4,6,7,9,11], "mixolydian":[0,2,4,5,7,9,10],
        "phrygian":[0,1,3,5,7,8,10],
        "pentatonic":[0,2,4,7,9], "minorPentatonic":[0,3,5,7,10],
    }
    for mode, scale in scales.items():
        mode_panel(mode)
        if mode=="minor":
            page.locator("#modeMore").press("Enter")
            button("标准转换").click()
        apply()
        expect(page.locator(".key-badge")).to_have_attribute("data-active","true")
        actual = [p-60 for p in attacks(mode)]
        if len(scale)==5:
            assert set(p%12 for p in actual)==set(scale),actual
        else:
            down = scales["minor"] if mode=="melodic" else scale
            assert actual==scale+[12]+down[::-1], (mode,actual)
        print(mode,actual)
        if mode=="dorian":
            page.locator(".key-export").click()
            xml=ET.parse(download(button("下载 MusicXML"),"dorian.musicxml"))
            assert xml.findtext(".//fifths")=="-2" and xml.findtext(".//mode")=="dorian"
            page.keyboard.press("Escape")
    assert page.evaluate("Object.values(localStorage).includes('0/minorPentatonic/standard')")
    import_file("Study.mid",data)
    expect(page.locator(".key-badge")).to_contain_text("C 小调五声")
    mode_panel()
    apply(button("恢复原调"))
    expect(page.locator(".key-badge")).to_have_attribute("data-active","false")
    source(data)
    import_file("Minor.mid",scale_file("Am",[57,59,60,62,64,65,67,69]))
    track("score")
    mode_panel("major")
    choose_option(page.locator("#targetKey"),3)
    expect(page.locator("[data-clip=arranged]")).to_contain_text("C 大调")
    apply()
    assert attacks("a-minor-to-c-major")==[60,62,64,65,67,69,71,72]
    import_file("Range.mid",scale_file("C",[21,24,28,31]))
    track("score")
    edge=take("lowest")
    mode_panel("minor")
    page.locator("#applyKey").click()
    expect(page.locator(".key-panel [role=alert]")).to_contain_text("A0")
    page.keyboard.press("Escape")
    compare(edge,take("lowest-preserved"),0)
    import_file("Unmarked.mid",scale_file(None))
    page.locator(".key-trigger").click()
    expect(page.locator(".key-note")).to_contain_text("未标明")
    expect(page.locator("#applyKey")).to_be_disabled()
    page.keyboard.press("Escape")


def mode_xml():
    def harmony(name,kind):
        return f'<harmony><root><root-step>{name}</root-step></root><kind>{kind}</kind></harmony>'
    def chord(pitches, tie=""):
        return "".join(f'<note>{"<chord/>" if i else ""}<pitch><step>{p}</step><octave>{4 if p in "GAB" else 5}</octave></pitch><duration>4</duration>{tie}<type>whole</type></note>'
                       for i,p in enumerate(pitches))
    data = musicxml().decode().split("<harmony>")[0] + '<barline location="left"><repeat direction="forward"/></barline>'
    data += harmony("G","dominant")+chord("GBDF")+'</measure><measure number="2">'
    data += harmony("C","major")+chord("CE",'<tie type="start"/>')+'</measure><measure number="3">'
    data += chord("CE",'<tie type="stop"/>')+'<barline location="right"><repeat direction="backward"/></barline></measure></part></score-partwise>'
    data = data.encode()
    import_file("Cadence.musicxml",data)
    track("score")
    original = take("cadence-source")
    for smart in (False,True):
        mode_panel("minor")
        page.locator("#modeMore").click()
        button("智能改编" if smart else "标准转换").click()
        apply()
        name = "cadence-smart" if smart else "cadence-standard"
        take_notes,_,keys = take(name)
        expected=[67,71 if smart else 70,74,77,72,75]*2
        assert [p for _,kind,_,p,v in take_notes if kind=="note_on" and v]==expected,take_notes
        assert [(t,k,v) for t,k,_,_,v in original[0]]==[(t,k,v) for t,k,_,_,v in take_notes]
        assert keys[0]=="Cm"
        page.locator(".key-export").click()
        xml = ET.parse(download(button("下载 MusicXML"),name+".musicxml"))
        assert len(xml.findall(".//repeat"))==2 and len(xml.findall(".//tie"))==4
        assert [k.text for k in xml.findall(".//kind")]==["dominant" if smart else "minor-seventh","minor"]
        page.keyboard.press("Escape")
        shot(name)
    source(data)
    import_file("Changing.musicxml",musicxml())
    track("score")
    mode_panel("minor")
    choose_option(page.locator("#targetKey"),2)
    apply()
    result,_,keys=take("two-keys")
    assert keys==["Dm","Am"] and [p for _,k,_,p,v in result if k=="note_on" and v]==[62,64,65,68,69,71,72,74],(keys,result)
    source(musicxml())


def mode_public():
    page.goto(base+"/#key/"+work+"/0",wait_until="domcontentloaded")
    wait_current()
    expect(page.locator("#playBtn")).to_be_enabled(timeout=90000)
    before = take("nocturne-original")
    page.locator('[data-seek-bar="2"]').first.click()
    expect(page.locator(".follow-highlight")).to_have_attribute("data-bar","2")
    page.wait_for_function("Number(document.querySelector('#seekSlider').value)>0")
    at=float(page.locator('#seekSlider').input_value())
    mode_panel("minor")
    choose_option(page.locator('#targetKey'),-3)
    expect(page.locator("[data-clip=arranged]")).to_contain_text("C 自然小调")
    expect(page.locator("#modePreferences")).to_be_hidden()
    picker = page.locator("#targetMode")
    picker.press("Enter")
    expect(page.locator(".mode-option")).to_have_count(10)
    assert page.evaluate("""() => {
      const menu = document.querySelector('.choice-menu').getBoundingClientRect();
      const art = document.querySelector('.piece-art').getBoundingClientRect();
      return menu.top >= art.bottom - 1 && menu.bottom <= innerHeight;
    }""")
    shot("mode-picker")
    page.keyboard.press("Escape")
    for m in ("dorian","major","lydian","minor"):
        choose_option(picker,m)
        expect(picker).to_have_attribute("data-value",m)
    shot("nocturne-desktop")
    page.locator("[data-clip=original]").click()
    page.locator("[data-clip=arranged]").click()
    apply()
    expect(page.locator("#listeningVersion")).to_have_attribute("data-value","virtuosonet")
    expect(page.locator(".key-badge")).to_contain_text("C 自然小调")
    page.wait_for_function("t=>Math.abs(Number(document.querySelector('#seekSlider').value)-t)<.15",arg=at,timeout=5000)
    report["playhead"] = [at,float(page.locator('#seekSlider').input_value())]
    expect(page.locator(".key-trigger")).to_have_attribute("aria-expanded","false")
    assert page.locator(".key-badge").evaluate("""el=>{
      const r=el.getBoundingClientRect();
      return r.height>=44 && r.top>=document.querySelector('.piece-name h1').getBoundingClientRect().bottom &&
        r.bottom<=document.querySelector('.piece-album').getBoundingClientRect().top+1;
    }""")
    shot("nocturne-applied")
    changed = take("nocturne-Cm")
    assert changed[1]==before[1] and changed[1] and changed[2][0]=="Cm"
    assert sorted((t,k,ch,v) for t,k,ch,p,v in before[0])==sorted((t,k,ch,v) for t,k,ch,p,v in changed[0])
    assert before[0]!=changed[0]
    page.locator(".key-export").click()
    page.locator(".key-row").filter(has_text="分享调性链接").click()
    share=page.get_by_role("textbox",name="调性链接").input_value()
    assert share==base+"/#key/"+work+"/-3/minor/smart"
    report["share"]=share
    page.keyboard.press("Escape")
    print_score("nocturne-Cm")
    page.evaluate("localStorage.setItem('"+pref+"','2')")
    page.goto("about:blank")
    page.goto(share,wait_until="domcontentloaded")
    wait_current()
    expect(page.locator(".key-badge")).to_contain_text("C 自然小调")
    assert page.evaluate("localStorage.getItem('"+pref+"')")=="2"
    page.set_viewport_size(phone)
    page.locator(".key-badge").tap()
    page.locator("#modeMore").tap()
    expect(page.locator("#modePreferences")).to_be_visible()
    expect(page.locator("#modePreferences [role=checkbox]")).not_to_be_checked()
    shot("phone-preferences")
    page.locator("#modeMore").tap()
    page.locator("#targetMode").tap()
    page.locator(".choice-option[data-value=lydian]").tap()
    shot("nocturne-phone")
    apply()
    expect(page.locator(".key-badge")).to_contain_text("C 利底亚")
    choose_language(page,"en")
    for w,h in [(390,844),(320,720),(844,390),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.locator(".key-trigger:visible, .key-badge:visible").first.tap()
        expect(page.locator("#targetMode")).to_contain_text("Lydian")
        shot("modes-en-"+str(w))
        if w>880:
            page.wait_for_function("""() => {
              const box=document.querySelector('.key-panel').getBoundingClientRect();
              return box.top>=-1 && box.bottom<=document.querySelector('.player').getBoundingClientRect().top+1;
            }""",timeout=5000)
        page.keyboard.press("Escape")
    page.set_viewport_size(desktop)
    choose_language(page,"zh-CN")
    mode_panel()
    apply(button("恢复原调"))
    assert not page.evaluate("localStorage.getItem('"+pref+"')")
    compare(before,take("nocturne-restored"),0)




with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(locale="zh-CN", has_touch=True, viewport=desktop, service_workers="block")
    page.set_default_timeout(25000)
    page.on("pageerror",lambda e:report['errors'].append(str(e)))
    mode = sys.argv[3] if len(sys.argv)>3 else "all"
    if mode not in ("public","private","library","studio","mode-studio","mode-library","modes","mode-public","mode-files","all"):
        raise ValueError("Invalid scenario")
    try:
        if mode in ("public","all"):
            public()
        if mode in ("private","all"):
            private()
        if mode in ("modes","mode-files"):
            mode_midi()
            mode_xml()
        if mode in ("modes","mode-public"):
            mode_public()
        if mode in ("studio","mode-studio"):
            studio(mode=="mode-studio")
        if mode in ("library","mode-library"):
            library(mode=="mode-library")
        assert not report["errors"], report["errors"]
        report["passed"] = True
    finally:
        if not report.get("passed"):
            print(page.url,page.locator("body").inner_text()[:550])
            page.screenshot(path=out/"failure.png")
        (out/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
        browser.close()
