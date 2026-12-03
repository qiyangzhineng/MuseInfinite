# Muse Infinite

macOS 创作桌面项目，基于 MuseCanvas 0.23.1 的本机定制版。当前版本 **1.2.5**，适用于 Apple Silicon。

## 功能

- 原生 macOS 窗口、菜单、Dock 图标与下载/文件选择。
- 无限画布、图片与视频创作、素材库、提示词库。
- 主窗口内统一账号管理，支持浏览器登录、单个和批量 Cookie 导入及教程。
- 41 项精选模板、工作流、参考图与案例，可建立画布或填入提示词。
- 明暗主题、紧凑工作区与标准工作区。

## 安装

下载 [1.2.5 完整 DMG](https://github.com/qiyangzhineng/MuseInfinite/releases/download/v1.2.5/Muse-Infinite-1.2.5-mac-arm64.dmg)，打开后将应用拖入「应用程序」。[发布页](https://github.com/qiyangzhineng/MuseInfinite/releases/tag/v1.2.5) 提供 SHA-256 校验文件。安装包使用本地临时签名，未进行 Apple 公证。

安装包较大，作为 Release 附件保存，不提交到 Git 历史。账号、Cookie、密钥、用户作品和运行日志不属于项目内容。

## 构建与开发

环境：macOS Apple Silicon、Xcode Command Line Tools（Swift）、Node.js/npm、Python 3。

1. 先从已发布的 Release 安装应用到 `~/Applications/Muse Infinite.app`，提供原有 Runtime。
2. 在项目目录执行 `npm ci`。
3. 执行 `./build-local.sh`。可用 `MUSE_APP=/path/to/Muse\ Infinite.app ./build-local.sh` 指定目标应用。

构建前请关闭桌面窗口。脚本先运行回归测试，在临时副本中更新前端和原生容器、编译并验签，成功后才替换目标应用。上一版保留在 `~/Library/Application Support/Muse Infinite/Build Backups`；用户数据仍保存于 `~/Library/Application Support/MuseCanvas`。

开发检查与打包：

- `npm test`：Cookie、批量导入恢复、账号筛选、模板资源与收藏数据的回归测试。
- `npm run build:web`：重建前端，校验补丁、路由、草稿保存和语法。
- `./scripts/package-mac.sh`：创建 DMG、验证镜像并生成 SHA-256；安装快捷方式指向通用 `/Applications`。
- `MUSE_APP` 可指定应用路径；`MUSE_OUTPUT_DIR` 可指定安装包目录；`MUSE_BACKUP_DIR` 可指定构建备份目录。

## 项目结构

- `Main.swift` / `Info.plist`：原生 AppKit / WKWebView 容器。
- `*.cjs`、`pool_patch.py`：可重复执行的前端补丁与账号页构建。
- `experience.js`、`library.js`、`workspace.js`、`polish.js`：定制交互组件。
- `web/`：当前前端构建结果及本地模板资源。
- `upstream/`：重建补丁所需的原始前端文件。
- `accounts.*`、`account-logic.js`、`account-hardening.js`、`cookie-guide.html`：账号界面与教程。
- `使用说明.txt`、`界面检查记录.txt`：使用说明、检查范围和已知限制。

## 当前版本与验证范围

1.2.5 增加最近画布直达、素材/提示词/模板会话筛选恢复、电商表单恢复与粘贴商品图。保留画布自动保存、统一账号管理与电商成片流程。更新历史见 [RELEASE_NOTES.md](RELEASE_NOTES.md)。

40 项自动测试通过，包含实际 FFmpeg 与模拟 Muse 服务的导出测试。桌面实测涵盖素材搜索恢复、快捷打开画布；此前已完成真实 Muse 电商成片导出验证。全软件二三级界面的智能化改造与逐项验收尚未完成；WebDAV、语音与其他 Mac 兼容性未完成验收。

## 第三方组件

本仓库保存的是原生容器与前端定制工程，并非原后端完整源码。后端编译组件与其原有许可证保留在 Release 安装包中；不改变或重新授予第三方组件的许可。参考图及案例来源见模板详情。

上游同步：1.1.0 合并官方 Mac 0.21.2 重新打包后的8个变动文件。Windows 0.21.3 浏览器探测不适用于Mac。重新同步可设置 MUSE_UPSTREAM_ZIP 指向已校验的官方Mac安装包再运行 build-local.sh。

本次完整同步详见 RELEASE_NOTES.md 与界面检查记录.txt。构建前端会校验上游重命名后的引用绑定保持不变。

升级旧安装到 1.1.0 时，运行 `MUSE_UPSTREAM_ZIP=/绝对路径/MuseCanvas-0.23.1-mac-arm64.zip bash build-local.sh`。脚本核对完整包 SHA-256，并保留旧应用备份。

## 电商成片

桌面导航「电商成片」或 `⌘9` 打开单页工作台。上传商品图后可填写名称、真实卖点、比例与音乐风格，自动准备三段 6 秒分镜。确认分镜后，后台顺序调用 Muse 图生视频，保存片段，合成字幕、原创合成轻音乐及转场，输出 18 秒 H.264/AAC MP4，可直接预览并下载。

- `commerce/core.cjs`：分镜规则、字幕安全转义、音乐合成、FFmpeg 参数。
- `commerce/server.cjs`：仅监听回环地址的任务服务；读写本地任务，调用已有 Muse 协议服务，执行 FFmpeg；API 与媒体均要求本机凭证。
- `commerce/index.html` / `app.js` / `style.css`：上传、编辑分镜、进度、暂停/继续、预览及下载。
- `CommerceBridge.swift`：原生启动、导航与生命周期。任务和独立访问凭证在 `MuseCanvas/data/commerce`，不会打包进仓库。

分镜是可编辑的电商镜头结构，不自动判断商品功效或材质。原图作为每段的视觉参考；配乐为本地合成，不依赖额外音乐 API。生成源为 720p，统一输出 1080p，不代表新增原生细节。

恢复时复用已保存的任务编号与视频片段；提交瞬间断开且未获得编号时，不自动重发，需先核对上游任务。后台任务错误不删除素材。关闭软件时保存进度，再次打开工作台继续。

验证：`npm test`；使用真实 FFmpeg 与模拟 Muse 服务验证完整导出、暂停恢复、重复提交保护与媒体鉴权：

```sh
MUSE_TEST_RUNTIME="/path/to/Muse Infinite.app/Contents/Resources/Runtime" node --test tests/commerce-integration.test.cjs
```

分镜编辑自动保存，刷新时恢复本机未同步草稿；开始前先完成保存。暂停后等待当前操作收尾再继续，保留原任务编号。已有全部视频片段时，无需 Muse 在线即可重新合成。
