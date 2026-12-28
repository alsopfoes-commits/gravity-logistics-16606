# 来源、制作方式和许可

## 项目内容

本题沿用《重力物流》原工程，保留题目、四关框架、PlayCanvas standalone 运行方式与原 MIT 声明。原始需求见 [REQUIREMENTS.md](REQUIREMENTS.md)，起始版包含相同副本。未使用第三方游戏场景、品牌标志、下载模型、图片素材、音频、字体包、真实物流数据或玩家账户数据。

|内容|生成依据及可复核文件|
|---|---|
|布局、参数和关卡文案|[src/levels.js](../src/levels.js) 用显式坐标、转轴比例、轨道长度、角度、制动系数及弹射速度定义。起始版的 [同名文件](../starter/src/levels.js) 逐字节一致。|
|三维模型和材质|[src/scene.js](../src/scene.js) 创建球体、箱体、圆柱、灯光和相机。轨面、端帽、转轴、弹簧与制动纹路均由图元组合而成。|
|界面和图形|[index.html](../index.html) 的货箱线形标志、轨迹 SVG 和 [样式表](../src/style.css) 为本题绘制。字体使用设备系统字体。|
|代码和测试|[运动模型](../src/physics.js)、[交互](../src/main.js)、[起始骨架](../starter/src/main.js)、[测试](../tests/) 和 [复测流程](../tools/verify.mjs) 为本题制作与修订。开发过程有 AI 辅助，具体变动见 [ITERATION.md](ITERATION.md)。|
|试玩证据|[参考版脚本](../tests/browser.mjs) 和 [起始版脚本](../starter/layouts.mjs) 从本地实际页面生成截图。原始 stdout、stderr 与退出码见 [environment.txt](environment.txt) 标出的文件。|

原始需求文件 SHA-256 为 `5ff042516021309a24f76a5b6acabd4218df557a3f9bf563e01bda9494039836`。两份游戏依赖锁沿用原工程，SHA-256 均为 `fccf7755801dce1203d7a39e277efcf090fb883d88dd1c8fbccd96ea337d880e`。当前分发文件的散列见 [SHA256SUMS](../SHA256SUMS)。这些校验值可比对文件内容，不能单独证明权属。

## 许可和第三方声明

项目原有 MIT 版权声明为 Copyright (c) 2026 Alseons，见 [项目许可](../LICENSE) 和 [起始版许可](../starter/LICENSE)。项目原创代码、配套文档、关卡和程序生成的原创图形沿用该许可，支持 AI 模型训练、评测和改写用途。保留原有版权及许可通知。第三方组件适用自身许可。本说明不替代第三方授权或权属审查。

|组件|用途|来源与随附文本|
|---|---|---|
|[PlayCanvas Engine](https://github.com/playcanvas/engine) 2.25.0|生产版和起始版均打包该运行时|[MIT](licenses/PlayCanvas-LICENSE.txt)。两版的 public/licenses 和 dist/licenses 均有引擎与项目许可。|
|[@types/webxr](https://www.npmjs.com/package/@types/webxr) 0.5.24|引擎依赖的类型声明|[MIT](licenses/WebXR-types-LICENSE.txt)|
|[Vite](https://github.com/vitejs/vite) 8.4.6|本地开发、构建与预览|[MIT 及其附带声明](licenses/Vite-LICENSE.txt)|
|[Playwright Core](https://github.com/microsoft/playwright) 1.66.1|测试浏览器驱动|[Apache-2.0](licenses/Playwright-LICENSE.txt)、[NOTICE](licenses/Playwright-NOTICE.txt)、[第三方说明](licenses/Playwright-ThirdPartyNotices.txt) 及 [serverRegistry](licenses/Playwright-serverRegistry.js.LICENSE.txt)、[utilsBundle](licenses/Playwright-utilsBundle.js.LICENSE.txt)、[webp](licenses/Playwright-webp_codec.LICENSE.txt)|
|[@sparticuz/chromium](https://github.com/Sparticuz/chromium) 158.0.1 和 modern-tar 0.8.7|可选 Linux x64 测试工具，分开安装|[封装包 MIT](licenses/Sparticuz-LICENSE.txt)、[解包工具 MIT](licenses/Modern-Tar-LICENSE.txt)。Chromium 二进制及其组件另有自己的许可，本交付不附带这些二进制。|

[参考版锁文件](../package-lock.json)、[起始版锁文件](../starter/package-lock.json) 和 [可选测试工具锁文件](../tools/chromium/package-lock.json) 列明版本、来源、完整性校验及依赖信息。构建与测试工具本体不随静态页面分发。第三方许可原文中的公开署名和项目联系方式按原样保留。
