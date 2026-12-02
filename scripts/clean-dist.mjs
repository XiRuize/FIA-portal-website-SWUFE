import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * 跨平台的构建产物清理。
 *
 * 原 `clean` 脚本写的是 `rm -rf dist`，在 Windows 的 `cmd`（pnpm 默认 shell）下
 * 直接报「'rm' 不是内部或外部命令」，导致 `pnpm build` 的 prebuild 失败。
 * 这里统一用 Node 的 fs.rmSync，Windows / macOS / Linux 行为一致。
 */
const targets = process.argv.slice(2);
const list = targets.length > 0 ? targets : ['dist'];

for (const target of list) {
  rmSync(resolve(process.cwd(), target), { recursive: true, force: true });
  console.log(`[clean] removed ${target}`);
}
