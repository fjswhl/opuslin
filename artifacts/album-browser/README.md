# 作品集与手机端验收

[作品集列表](albums.png) · [作品集详情](nocturnes.png) · [待补谱位置](partial-phone.png) · [多谱本切换](versions-narrow.png) · [跟谱连播](continuous.png)

[手机首页](../mobile-listening/home.png) · [手机作品集](../mobile-listening/albums.png) · [曲目列表](../mobile-listening/album.png) · [竖屏跟谱](../mobile-listening/follow.png) · [横屏跟谱](../mobile-listening/landscape-player.png) · [练琴](../mobile-listening/practice.png)

## 复测

需要项目依赖、uv 和本机 Chrome。首次打开曲目时需能访问曲库和钢琴音色。在项目根目录启动本地构建预览。

```sh
npm run catalog:works
npm run typecheck
npm run build
node_modules/.bin/vite preview --port 4188 --strictPort
```

在另一个终端的项目根目录运行下列命令，更新截图和两份报告。

```sh
uv run --no-project --with playwright python scripts/verify-albums.py http://127.0.0.1:4188 artifacts/album-browser
uv run --no-project --with playwright python scripts/verify-mobile-listening.py http://127.0.0.1:4188 artifacts/mobile-listening
```

## 检查范围

- [作品集报告](walkthrough.json)逐项比对浏览器加载的作品集与曲库清单，检查搜索、筛选、分页、键盘返回、直接打开与刷新、切换谱本、加载失败重试。播放验证记录音符触发消息和播放进度，检查封面一致性，将进度拖到曲末后验证自动切换和取消连播。只试听了报告中列出的曲目。
- [手机布局报告](../mobile-listening/walkthrough.json)记录 320、375、390、430 像素宽的竖屏及 844 × 390 横屏。覆盖中英文、触控导航、搜索、作品和作品集、跟谱、练琴、来源面板、我的音乐、试听、演奏室和扒谱。检查页面宽度、可见控件越界及首行乐谱与播放栏的位置。横向滚动的主题和搜索建议单独处理。

这些记录来自 Chrome 模拟触摸和视口尺寸，未覆盖实体手机的系统键盘、安全区和浏览器工具栏变化。
