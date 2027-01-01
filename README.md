# 轻舟浏览器官网

[Si-Yang-ME.github.io](https://si-yang-me.github.io) — 轻舟浏览器 Qingzhou Browser 的官方站点，Apple 风格单页，提供正式签名 APK 直贴下载。

## 结构

- `index.html` / `style.css` / `script.js`：纯静态页面、样式与交互，无构建步骤、无外部字体或占位图。
- `manifest.json`、`icon-192.png`、`icon-512.png`：PWA 清单与本地绘制的浏览器图标。
- `404.html`：同风格错误页。
- `CNAME`：保留原有自定义域名配置。

## 直接下载

页面内置当前版本 `v1.3.8` 的 APK 直链、SHA-256 校验和一键复制按钮，并在运行时从 GitHub Releases API 自动同步最新正式签名资产；API 不可用时仍使用内置直链：

```
https://github.com/Si-Yang-ME/qingzhou-browser/releases/download/v1.3.8/qingzhou-browser-v1.3.8.apk
```

对应源码与发行说明见 [qingzhou-browser](https://github.com/Si-Yang-ME/qingzhou-browser)。本站与浏览器源码均以 **GPL-3.0-only** 授权。
