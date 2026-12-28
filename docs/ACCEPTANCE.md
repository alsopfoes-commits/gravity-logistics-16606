# 验收对照 · #16606

[原始需求](REQUIREMENTS.md) 保留原文。下表给出本版判据、证据和新增机构的可复核行为。复测前在解压目录执行 `sha256sum -c SHA256SUMS` 可核对分发时的内容。重新运行测试会更新日志与截图，耗时、截图编码和本机警告不要求逐字节相同。

## 验收矩阵

|需求|要观察的行为|实现及本次证据|
|---|---|---|
|R01 运行与画面|锁定安装后可开发、构建和通过 HTTP 打开。画面有货球、扫描轨、转轴和接收器。|[依赖锁](../package-lock.json) · [安装](reference-install.txt) · [构建](build.txt) · [开发入口](dev-test.txt) · [首屏](desktop-initial.png)|
|R02 可调路径|每关 3 或 4 轨，每轨 4 个预设。偏心转轴两臂不等长，轨道转动后画布图像发生变化。|[几何](../src/levels.js) · [场景](../src/scene.js) · [键盘和画布检查](browser-test.txt) · [几何断言](../tests/physics.test.js)|
|R03 物理运动|120 Hz 重力积分，有限轨顶面接触、切向阻尼、滚动、腾空、一次弹射和制动。禁用标准路线中的特殊机构改变该路线结果。|[模型](../src/physics.js) · [23 项测试记录](physics-test.txt) · [第三关弧线](bay-3-delivered.png)|
|R04 四关|每条轨至少接触一次，球心向下穿越接收口时距离中心不超过半宽减球半径。按关累计，末关显示 MISSION COMPLETE。|[第一关](bay-1-delivered.png) · [第二关](bay-2-delivered.png) · [第三关](bay-3-delivered.png) · [第四关](bay-4-delivered.png) · [触控终局](mobile-complete.png)|
|R05 失败和复位|偏口、漏扫、越界、14 秒超时均拒绝交付。复位清空时间、速度、扫描，保留角度与上次轨迹。|[偏口](desktop-miss.png) · [漏扫](bay-4-missing.png) · [四类失败和复位断言](../tests/browser.mjs) · [输出](browser-test.txt)|
|R06 操控和反馈|鼠标和模拟触控各走完四关并重开。数字键调角、Space 释放、R 复位，运行中不能调角。触控场景检测按钮尺寸、标签与画布边界。|[交互](../src/main.js) · [桌面与触控日志](browser-test.txt) · [手机首屏](mobile-initial.png) · [手机失败](mobile-miss.png)|
|R07 独立起始工程|不依赖父工程，在临时目录独立安装、构建、预览四个不同画面，前后翻页均可循环。无运动求解或通关预设表。|[起始说明](../starter/README.md) · [安装](starter-install.txt) · [构建](starter-build.txt) · [浏览器](starter-browser-test.txt) · [截图](starter.png)|
|R08 测试及评分|物理验证覆盖全部预设。浏览器操作可见控件，记录失败、轨迹复位、扫描数、时间、通关和错误。可按表独立评分。|[自动复测](../tools/verify.mjs) · [环境及退出码](environment.txt) · [Agent 操作与评分](AGENT-RUBRIC.md)|
|R09 来源和授权|自制场景、几何、代码和说明可定位，保留项目及第三方声明，交付不依赖生产数据或账户。|[来源与适用许可](PROVENANCE.md) · [MIT](../LICENSE) · [第三方文本](licenses/) · [校验清单](../SHA256SUMS)|

## 本次复测记录

在 Linux x64 执行 `node tools/verify.mjs --linux-browser`，退出 0。各子命令均为 0，具体命令和输出文件见 [environment.txt](environment.txt)。[npm 版本](npm-version.txt) 和 [备用 Chromium 安装输出](linux-browser-install.txt) 随附。起始版独立安装后从其自身 dist 打开。参考版开发入口检查一次发射、首次扫描和键盘复位。生产版使用真实 HTML、PlayCanvas 和 Playwright 的 click、tap、键盘事件。测试对浏览器外部请求、加载失败、页面异常或控制台错误设有断言。

|场景|枚举组合|成功|落点偏出|超时|越界|口内漏扫|
|---|---:|---:|---:|---:|---:|---:|
|01|64|3|45|16|0|0|
|02|64|2|42|20|0|0|
|03|64|2|45|16|1|0|
|04|256|2|189|64|0|1|

合计 448 种单关输入在 [物理层](physics-test.txt) 枚举。浏览器验证的是指定成功路线及反例。成功比例是均匀枚举的结果，不能当作玩家通过率。

## 范围与限制

- Chromium 158.0.8127.0，无头软件渲染。1280×900 桌面和 390×844、DPR 2 触控模拟分别完成四关。320×700 与 844×390 额外检查首关布局和按钮尺寸，未在这两种尺寸另走完整任务。未检查实体手机、跨浏览器、离线首次安装或真人表现。
- 固定步长适用于游戏判定。每次渲染最多积累 0.1 秒仿真时间，不将仿真秒数作为墙上耗时。接收口用穿越判定，不模拟容器侧壁碰撞。单面轨道无端角反弹或三维接触求解。
- npm 在本机输出环境配置名 `http-proxy` 的兼容性警告，无代理值。两个构建均有 Vite 大于 500 kB 的分块提示。它们保留在原始输出中，未导致构建失败。
