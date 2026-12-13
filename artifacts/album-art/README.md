# 作品集封面验收

[16 张封面样张](covers.png) · [发现页](discovery.png) · [作品集列表](albums.png) · [手机列表](phone.png) · [英文详情](detail-en.png) · [横屏](landscape.png) · [播放时跟谱](follow.png)

## 检查范围

在 Chrome 的本地生产构建上，按界面的「下一页」遍历 40 页，共 797 集。去掉作曲家、标题和编号后，将每张封面在浏览器中绘制成 48 × 48 像素的缩略图并比较像素摘要。另将 SVG 去掉颜色、文字和样式后比较图形结构。两项各得到 797 个不同结果。[验收记录](report.json)还列出了缩小后平均颜色差最小的六对，便于肉眼复查。相似度按去掉标题区后缩至 12 × 8 像素的 RGB 平均绝对差计算。

检查了文字边界、标题和底色对比度、首页按需加载、键盘打开、直接刷新、中英文切换、收藏、作品资料和缩略图一致性。阻断封面数据下载后确认备用封面和可播放曲目仍然可见。样张以四列排列真实封面，其余截图保留应用布局。手机检查使用模拟触控和浏览器视口。

## 复测

项目根目录中运行 `npm run typecheck`、`npm run build`，然后启动预览。

```sh
node_modules/.bin/vite preview --port 4188 --strictPort
```

在另一个终端中执行以下命令。后两个流程还会核对选版、连播换曲、跟谱播放器和手机横竖屏布局。

```sh
uv run --no-project --with playwright python scripts/verify-album-art.py http://127.0.0.1:4188 artifacts/album-art
uv run --no-project --with playwright python scripts/verify-albums.py http://127.0.0.1:4188 artifacts/album-art/listening
uv run --no-project --with playwright python scripts/verify-mobile-listening.py http://127.0.0.1:4188 artifacts/album-art/mobile
cp artifacts/album-art/mobile/follow.png artifacts/album-art/follow.png
```
