import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { runScan, loadResourceMeta } from '../lib/scan.js';

export function createOwnedRoutes(ctx) {
  const { db, resources, config, http } = ctx;
  db.exec('CREATE TABLE IF NOT EXISTS file_owners(rel_path TEXT PRIMARY KEY, owner_id TEXT NOT NULL)');
  ctx.ownedBy = (row, identity) => Boolean(identity.authenticated &&
    db.prepare('SELECT owner_id FROM file_owners WHERE rel_path=?').get(row.rel_path)?.owner_id === identity.account.username);
  const busy = new Set();
  const rescan = () => runScan(db, { materialsDir: config.materialsDir,
    resourceMeta: loadResourceMeta(config.resourceMetaPath), restrictedCategories: config.restrictedCategories });
  function owner(req, res, id) {
    const identity = ctx.identityOf(req);
    if (!identity.authenticated || identity.account.source !== 'vpn') {
      http.sendError(res, 401, 'VPN_REQUIRED', '请连接自己的 VPN 后重试身份识别', ctx.cors); return null;
    }
    const row = resources.getRowById(id);
    if (!row) { http.sendError(res, 404, 'NOT_FOUND', '文件不存在', ctx.cors); return null; }
    if (!ctx.ownedBy(row, identity)) {
      http.sendError(res, 403, 'NOT_OWNER', '只能修改或删除自己上传的文件', ctx.cors); return null;
    }
    return row;
  }
  async function mutate(req, res, { id }, replacing) {
    const row = owner(req, res, Number(id)); if (!row) return;
    if (busy.has(row.rel_path)) return http.sendError(res, 409, 'FILE_BUSY', '该文件正在处理中', ctx.cors);
    busy.add(row.rel_path);
    let temp;
    try {
      const opened = await resources.openFile(Number(id));
      if (!opened.ok) return http.sendError(res, 404, opened.code, opened.message, ctx.cors);
      const root = await fs.realpath(config.materialsDir);
      const real = await fs.realpath(opened.path);
      if (!real.startsWith(root + path.sep) || (await fs.lstat(opened.path)).isSymbolicLink())
        return http.sendError(res, 403, 'FORBIDDEN_PATH', '文件路径不允许修改', ctx.cors);
      if (replacing) {
        const filename = new URL(req.url, 'http://localhost').searchParams.get('fileName') ?? '';
        if (path.extname(filename).toLowerCase() !== path.extname(real).toLowerCase())
          return http.sendError(res, 400, 'EXTENSION_MISMATCH', '替换文件须保持相同文件类型', ctx.cors);
        temp = path.join(path.dirname(real), '.' + randomUUID() + '.upload');
        await http.writeBodyToFile(req, temp, config.uploadMaxBytes);
        await fs.rename(temp, real);
      } else {
        await fs.unlink(real);
        db.prepare('DELETE FROM resources WHERE id=?').run(Number(id));
        db.prepare('DELETE FROM file_owners WHERE rel_path=?').run(row.rel_path);
      }
      rescan();
      return http.sendOk(res, { item: replacing ? resources.getById(Number(id)) : null }, 200, ctx.cors);
    } finally {
      if (temp) await fs.unlink(temp).catch(() => {});
      busy.delete(row.rel_path);
    }
  }
  return {
    list(req, res) {
      const identity = ctx.identityOf(req);
      const rows = identity.authenticated && identity.account.source === 'vpn'
        ? db.prepare('SELECT r.* FROM resources r JOIN file_owners o ON o.rel_path=r.rel_path WHERE o.owner_id=? ORDER BY r.id DESC').all(identity.account.username) : [];
      return http.sendOk(res, { items: rows.map(row => resources.toPublic(row)) }, 200, ctx.cors);
    },
    remove: (req, res, params) => mutate(req, res, params, false),
    replace: (req, res, params) => mutate(req, res, params, true),
  };
}
