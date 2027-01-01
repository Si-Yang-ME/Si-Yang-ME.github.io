# 轻舟浏览器官网

[Si-Yang-ME.github.io](https://si-yang-me.github.io)（[me.pkxrwe.cn](https://me.pkxrwe.cn)）— 轻舟浏览器 Qingzhou Browser 的官方站点，iOS 风格多页面设计，提供正式签名 APK 直贴下载。

## 页面结构

首页 + 9 个二级页面，均为可直接访问的静态 HTML：

| 页面 | 内容 |
| --- | --- |
| `index.html` | 产品首页、可交互 iPhone 样机（标签切换、深浅色、模拟搜索） |
| `features.html` | 功能全景、分类分段控件、玻璃实验室、详情弹层 |
| `privacy.html` | 明示同意模拟器、GDPR 数据主体权利、数据处理透明表 |
| `devices.html` | 手机/折叠屏/平板/手表实时变形预览与限定符参数 |
| `download.html` | APK 直贴链接、SHA-256、签名指纹、校验命令与安装步骤 |
| `opensource.html` | GPL-3.0 许可要点、12 个 Gradle 模块架构、本地构建命令 |
| `releases.html` | 版本历史时间线、发行说明与历史 APK 直链 |
| `guide.html` | 六步上手导览、手势与快捷键、可搜索 FAQ |
| `security.html` | 同签名更新校验流水线互动演示、WebView 防护矩阵 |
| `about.html` | 设计理念、技术栈、签名与法律声明 |

共享资源：`style.css`（iOS 设计系统与浅/深色主题）、`app.js`（导航、命令面板、深浅色、复制、动态岛提示、各页交互与 Release 同步）、`manifest.json`、`icon-192.png`、`icon-512.png`、`404.html`、`CNAME`。纯静态，无构建步骤、无外部字体或占位图。

## 交互能力

- iOS 风格分组列表、51×31 开关、分段控件、底部标签栏、从底部滑入的 Sheet、动态岛提示、大标题导航与滚动进度条。
- 浅色 / 深色外观切换并持久化，默认跟随系统；支持 `prefers-reduced-motion`。
- 命令面板（`⌘K` / `Ctrl+K`）支持模糊搜索全部页面与快捷操作，键盘上下选择、回车跳转。
- 全局一键复制（含剪贴板回退）与实时 Release 元数据同步（6 小时缓存，API 不可用时静态兜底）。

## 直接下载

页面内置当前版本 `v1.3.8` 的 APK 直链、SHA-256 校验和一键复制按钮，并在运行时从 GitHub Releases API 自动同步最新正式签名资产：

```
https://github.com/Si-Yang-ME/qingzhou-browser/releases/download/v1.3.8/qingzhou-browser-v1.3.8.apk
```

对应源码与发行说明见 [qingzhou-browser](https://github.com/Si-Yang-ME/qingzhou-browser)。本站与浏览器源码均以 **GPL-3.0-only** 授权。
