# 第二套前端 · 西财朱红改版（frontend-v2）

> 这套前端来自《FIA 网站系统交接手册》的 `03-portal/source`（2026-11-25），
> 是「团徽 + 策划案」风格的视觉改版：朱红／米白纸感、思源宋体标题、圆形校徽水印。
> 它与仓库根目录的第一套前端**业务完全一致**，只是外观不同。

## 为什么单独放在这里

目前两套前端**暂时并存**，方便对照与灰度：

| | 第一套（原版） | 第二套（本目录） |
| --- | --- | --- |
| 源码 | 仓库根目录 `src/` | `frontend-v2/src/` |
| 风格 | 深色光效 / 极光 / 蜡烛图终端 | 西财朱红 / 米白纸感 / 宋体 |
| 构建命令 | `pnpm build` | `pnpm build:v2` |
| 产物目录 | `dist/` | `dist-v2/` |
| 访问地址 | `https://fia2002.cn/#/` | `https://fia2002.cn/v2/#/` |
| 依赖包名 | `swufe-fia-website` | `swufe-fia-website-v2` |

两套共用同一个后端（`server/`）和同一份数据库／素材，接口都是同源 `/api`，
所以登录态、资料库闸门、后台数据完全一致。本目录**只包含前端**，
交接包里的 `server/`、`deploy/` 没有复制过来，避免出现第二套后端。

## 开发与构建

本项目是 pnpm workspace 成员，依赖由仓库根目录统一安装：

```bash
# 在仓库根目录
pnpm install        # 一次性安装两套前端的依赖
pnpm dev:v2         # 第二套开发服务器 http://127.0.0.1:5174/v2/
pnpm build:v2       # 构建到仓库根目录的 dist-v2/
pnpm build:all      # 两套一起构建
```

也可以进入本目录直接跑（端口 5174，路径前缀仍是 `/v2/`）：

```bash
cd frontend-v2
pnpm dev
pnpm build
pnpm check          # type-check + lint
```

> 端口与第一套错开：第一套 `5173`，第二套 `5174`，可以同时起。
> 后端仍需单独启动：`cd server && node src/index.js`。

## 关键配置

都在 [`vite.config.ts`](vite.config.ts)：

- `base: '/v2/'` —— 资源前缀挂到子路径，和原版在同一域名下并存；
  Nginx 用 `location /v2/` 指向 `dist-v2/`（见 `deploy/nginx/fia.conf`）。
- `build.outDir: '../dist-v2'` —— 产物落到仓库根目录，与 `dist/` 并排。
- 路由仍是 `createHashRouter`，所以换子路径不影响任何页面跳转。

## 关于「切换按钮」

后续计划是在页头加一个按钮，切换两套不同风格的前端。当前已经为此铺好路：

1. 两套都在同一域名下、各有独立入口（`/` 与 `/v2/`）；
2. 两套共用后端与数据，切换不会丢登录态；
3. 只要在页头放一个指向另一路径的链接（例如 `/v2/#/`），就能完成切换。

如果之后要**去掉**第二套，删掉本目录、`dist-v2/`，以及根 `package.json` 里的
`build:v2` / `dev:v2` 脚本和 Nginx 的 `/v2/` 配置即可，第一套完全不受影响。
