# 重力物流 · Gravity Logistics

用可旋转的扫描轨道运送货球。规划时调角，释放后观察重力、制动和弹射共同决定的轨迹。四个货舱分别考查惯性、反向输送、跨距和窄口落点。界面为英文，本说明和验收资料为中文。

![首关规划界面](docs/desktop-initial.png)

## 启动参考成品

已构建的网页在 [dist/](dist/)。使用支持 WebGL2 的浏览器，通过 HTTP 访问。已有 Python 3 时，可在仓库根目录执行以下命令，然后打开 [本地入口](http://127.0.0.1:8080/)。

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

从源码运行时使用 Node.js **24.24.0**、npm **11.21.3**。各工程锁定 PlayCanvas Engine **2.25.0**、Vite **8.4.6**、Playwright Core **1.66.1**。首次安装需要 npm 包源或对应缓存。开发与预览服务器均只监听回环地址，浏览器打开命令打印的 URL。

```sh
npm ci
npm run dev
```

停止开发服务器后，可重建并预览生产版。

```sh
npm run build
npm run preview
```

使用 PlayCanvas Engine standalone。入口是网页和 ES 模块，无需 Editor 账户、项目导入、API 密钥或线上游戏服务。`file://` 可能阻止模块加载。两个 `dist/` 文件夹都采用相对资源路径，可分别部署在静态站点的子目录。

## 玩法

1. 在 **READY** 状态为每条轨道选择角度。斜线示意方向，负角向右下，正角向左下。平轨也能传递已有速度。蓝色弹簧首次接触时沿轨面法线弹射，粉色条纹在接触中制动。
2. 按 **RELEASE CARGO**。轨面变绿并出现勾号代表扫描成功。全部扫描后，球心向下越过接收口且球体宽度完全落在开口内才能交付。运行中锁定角度，界面显示仿真时间、速度、扫描数和尝试次数。终局保留末步速度。
3. 按 **RESET RUN** 回到起点。角度保留，上一次的虚线可与新一轮的点线对照。落点提示给出超出可接收范围的方向和距离。运行中也可以提前复位。
4. 成功后按 **NEXT BAY**。第四关出现 **MISSION COMPLETE** 后按 **NEW MISSION** 重开。进度仅保留在本页内。
5. 支持点击或触控。数字键 **1–4** 循环选择对应轨道，**Space** 释放，**R** 复位。**Tab** 与 **Enter** 操作聚焦控件。手机上可上下滚动，释放后结果和复位控件移到场景下方。

## 复测

在 Linux x64 上，本次实测使用下面这一条命令。其独立的 [浏览器依赖锁](tools/chromium/package-lock.json) 提供无系统浏览器时使用的 Chromium。它会在临时目录准备二进制，无需手动指定其路径。运行前请保留要对比的原始副本，脚本会刷新依赖目录、两个构建、截图和测试记录。

```sh
node tools/verify.mjs --linux-browser
```

已有兼容 Chromium 时可用 `CHROMIUM_PATH=/path/to/chromium node tools/verify.mjs`。也可以先执行 `npm ci` 和 `npx playwright-core install chromium`，再执行 `node tools/verify.mjs`。需要浏览器依赖的系统库和可用的 WebGL2 或软件渲染支持。测试使用本机 4185、4186、4189 端口，运行前应保持空闲。

若要分开执行，先准备好浏览器，按顺序运行以下命令。指定本地二进制时在相应 shell 中设置 `CHROMIUM_PATH`。受限 Linux 环境可加 `CHROMIUM_SINGLE_PROCESS=1`。

```sh
npm ci
npm test
npm run build
npm run test:dev
npm run test:browser
cd starter
npm ci
npm run build
npm run test:browser
```

`npm test` 包含 23 项测试并枚举全部 448 个单关组合。`test:dev` 检查开发入口，`test:browser` 通过真实生产页面操作。参考版测试覆盖桌面和触控两轮四关，起始版测试只检查四个静态场景。完整脚本会将起始版单独复制到临时目录安装，以排除从参考工程借用依赖的情况。

- [环境、运行顺序、原始日志索引和退出码](docs/environment.txt) · [物理输出](docs/physics-test.txt) · [开发入口](docs/dev-test.txt) · [参考版试玩](docs/browser-test.txt) · [起始版试玩](docs/starter-browser-test.txt)
- [原始需求](docs/REQUIREMENTS.md) · [独立起始工程](starter/README.md) · [逐项验收](docs/ACCEPTANCE.md) · [Agent 试玩与评分](docs/AGENT-RUBRIC.md)
- [迭代与实测反馈](docs/ITERATION.md) · [来源和第三方声明](docs/PROVENANCE.md) · [MIT](LICENSE)

## 工程分工与边界

|路径|内容|
|---|---|
|[src/levels.js](src/levels.js)|货舱布局、角度预设和机械参数，起始版使用相同数据|
|[src/physics.js](src/physics.js)|固定 120 Hz 的二维运动、单面接触和接收判定|
|[src/scene.js](src/scene.js)|PlayCanvas 三维图元、转轴、材质、正交相机、标签与轨迹投影|
|[src/main.js](src/main.js)、[src/style.css](src/style.css)|关卡状态、控制、HUD、失败说明和适配|
|[tools/verify.mjs](tools/verify.mjs)|安装、测试、构建、取证与隔离起始工程|

物理模型仅用于解谜。轨道在释放后固定，转轴偏移改变端点位置。模型简化了滚动惯量与碰撞，忽略端帽侧碰、真实弹簧形变和三维侧向运动。仿真限时 14 秒，低帧率机器上实际等待可能更长。交付的浏览器记录来自无头 Chromium 软件渲染和触控模拟，未做实体手机、其他浏览器或独立真人评测。

## Independent clean-room rerun

The complete output from a fresh archive extraction, with both original distribution directories removed before rebuilding, is recorded in [independent-verification.txt](docs/independent-verification.txt). All child commands exited zero.
