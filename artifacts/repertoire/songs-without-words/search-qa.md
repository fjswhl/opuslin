# 《无词歌》检索复验

先在项目根目录启动本地 Vite 服务。复验需要 Python Playwright 和已安装的 Chrome。将 `all.tsv` 和 `verify-search.py` 放在同一目录，执行以下命令。若使用其他端口，替换地址即可。

```sh
npm run dev -- --port 5173 --strictPort
```

在另一个终端从项目根目录运行。

```sh
python3 artifacts/repertoire/songs-without-words/verify-search.py http://127.0.0.1:5173 --output /tmp/songs-search.json
```

程序比对浏览器取得的标题、曲谱目录、专辑和作品索引与当前工作区的 SHA-256，核对 48 首合辑的曲序，再执行 2,232 个检索词及 14 个反例。通过时退出码为 0，报告中 `passed` 为 2246，`failed` 和 `errors` 为空。曲目按第一册第一首至第八册第六首连续编号，同名结果用英文逗号分隔。只校验该套曲目的命中，保留其他作者的同名曲。

检查使用实际作品检索线程、专辑索引、浏览搜索，以及谱库和作曲家页的筛选逻辑。每册只匹配一首时，作品结果须定位该首。同册同名的多首可在作品目录合并为一册，浏览页须分别提供相应曲目。整册和全集检索可直接返回专辑。本项复验不请求生产接口。
