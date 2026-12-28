# 重力物流 · 独立起始工程

本目录可单独复制给开发者。按本地 [REQUIREMENTS.md](REQUIREMENTS.md) 完成游戏。现有页面只展示四套静态布局，提供 PlayCanvas 相机、灯光、原始材质、轨面、转轴位置、货球和接收口。**Next layout** 和 **Previous layout** 可循环查看。尚无释放流程、运动求解、通关状态或答案表。

## 运行

使用 Node.js 24.24.0、npm 11.21.3，浏览器需支持 WebGL2。使用 PlayCanvas Engine 2.25.0 standalone。首次安装需要 npm 包源或对应缓存。

```sh
npm ci
npm run dev
```

打开终端显示的本机地址。停止后使用 `npm run build` 和 `npm run preview` 重建并预览。现成的 `dist/` 也可通过静态 HTTP 服务器打开。

内附 [layouts.mjs](layouts.mjs) 仅验证四个布局的画面变化和双向翻页。构建后执行 `npx playwright-core install chromium`、`npm run test:browser`，或指定 `CHROMIUM_PATH` 为本机 Chromium 的路径。测试监听本机 4189 端口，并生成 `starter.png`。

## 素材和新增机构规格

[src/levels.js](src/levels.js) 提供几何输入。XY 平面中 x 向右，y 向上，长度按米。每条轨道以给定点为转轴，`pivot` 表示左端到转轴占全长的比例，`options` 为角度预设，正角逆时针。货球半径 0.23，轨面厚度 0.15，重力加速度取 9.81 m/s²。`goal.width` 表示接收口内宽。

- 普通轨道为钢色，扫描成功需接触轨道上表面。
- `brake` 表示接触时沿轨道方向的额外阻尼系数，单位 s⁻¹，使用粉色标记。
- `spring` 表示每次释放后首次接触蓝色弹簧轨时，沿向上法线的离轨速度，单位 m/s。后续接触按普通轨道处理。
- 请实现原始需求的完整操作、反馈与验收。预设关卡和运行环境已给出，另需自行编写游戏玩法测试。

图元和布局为本题原创，适用 [MIT](LICENSE)。随包提供 [PlayCanvas 许可](public/licenses/PlayCanvas-LICENSE.txt)。Vite 和 Playwright Core 仅用于构建和布局测试，遵循各自软件包许可。
