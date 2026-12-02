/**
 * 两套前端之间的互跳。
 *
 * ## 部署形态
 *
 * - 第一套（原版，深色光效）：站点根路径 `/`，构建产物 `dist/`
 * - 第二套（西财朱红改版）：子路径 `/v2/`，构建产物 `dist-v2/`
 *
 * 两套都是 hash 路由（`/#/history`、`/v2/#/history`），因此切换时
 * **保留当前页面的 hash**，用户切过去仍停在同一个页面。
 *
 * ## 为什么不用 `<Link>`
 *
 * 两套是两个独立的 SPA、两个不同的 `base`，跨应用不能走 React Router。
 * 这里直接算出一个绝对地址，用普通 `<a href>` 跳转（整页加载）。
 *
 * ## 本地开发
 *
 * `pnpm dev` 起第一套在 5173，`pnpm dev:v2` 起第二套在 5174；
 * 端口与 Nginx 生产路径不同，所以在 DEV 下要单独换端口，
 * 否则点「切换」会 404。
 */

/** 当前应用在部署时的 base：第一套 `/`，第二套 `/v2/` */
const BASE = import.meta.env.BASE_URL;

/** 当前跑的是不是第二套（西财朱红版） */
export const IS_SECOND_FRONTEND = BASE.startsWith('/v2');

/** 两套前端在开发态下的端口（与各自 vite.config.ts 保持一致） */
const DEV_PORTS = { first: '5173', second: '5174' } as const;

/** 需要切换到的目标应用 */
export const OTHER_FRONTEND = IS_SECOND_FRONTEND
  ? { path: '/', label: '光效版', hint: '切换回原版深色光效页面' }
  : { path: '/v2/', label: '朱红版', hint: '切换到西财朱红改版页面' };

/**
 * 生成「切换到另一套前端」的绝对地址。
 *
 * @param hash 可选，覆盖要带过去的 hash 路由（默认沿用当前页面的 hash）
 */
export function switchFrontendHref(hash?: string): string {
  const here = new URL(window.location.href);

  if (import.meta.env.DEV) {
    here.port = IS_SECOND_FRONTEND ? DEV_PORTS.first : DEV_PORTS.second;
  }

  here.pathname = OTHER_FRONTEND.path;
  // hash 路由必须带 `#`，否则 react-router 会把地址当成 `/` 之外的空路由
  here.hash = hash ?? (window.location.hash || '#/');
  here.search = '';
  return here.href;
}
