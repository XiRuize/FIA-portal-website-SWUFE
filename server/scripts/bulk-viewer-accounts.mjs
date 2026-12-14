#!/usr/bin/env node
/**
 * 批量创建账号：账号 = 邮箱，昵称 = displayName，可选角色与到期时间。
 *
 * 用法（在 server/ 目录下执行，需与线上同一份 .env / 数据库路径）：
 *
 *   node scripts/bulk-viewer-accounts.mjs people.csv accounts.csv \
 *     [--role=viewer|admin] [--expires=2027-07-31]
 *
 * 输入 CSV（UTF-8，可带 BOM）至少两列：邮箱 / 昵称（支持 email, nickname）。
 * 可选列：角色（admin / viewer）、到期（YYYY-MM-DD 或「永久」）。
 * 行内取值优先于命令行参数；viewer 必须有到期时间，admin 可以永久。
 *
 * 输出 CSV：email, nickname, role, password, expiresAt, note —— **含明文初始口令**，
 * 只用于随后发信，发完即删，不要提交到 git。已存在的账号跳过（不重置口令）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { buildConfig, createEnv } from '../src/lib/env.js';
import { openDatabase } from '../src/lib/db.js';
import { createAccountService, EMAIL_PATTERN, normalizeUsername } from '../src/lib/accounts.js';

const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith('--'));
const flag = (name, fallback = '') =>
  args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;
const defaultRole = flag('role', 'viewer');
const defaultExpires = flag('expires', '');
const [inputPath, outputPath] = positional;

if (!inputPath || !outputPath) {
  console.error(
    '用法: node scripts/bulk-viewer-accounts.mjs <people.csv> <accounts.csv> [--role=viewer|admin] [--expires=2027-07-31]'
  );
  process.exit(1);
}
if (!['viewer', 'admin'].includes(defaultRole)) {
  console.error('--role 只能是 viewer 或 admin');
  process.exit(1);
}

/** 极简 CSV 解析：支持双引号、逗号与换行 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 1; } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      if (row.some((v) => v.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((v) => v.trim() !== '')) rows.push(row);
  return rows;
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
function makePassword(length = 10) {
  let out = '';
  for (let i = 0; i < length; i += 1) out += PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)];
  return out;
}

/** 到期：空 / 永久 → null；YYYY-MM-DD → 当天 23:59:59（北京时间） */
function parseExpiry(value) {
  const raw = String(value ?? '').trim();
  if (!raw || ['永久', '长期', 'permanent', 'forever', '-'].includes(raw.toLowerCase())) return null;
  const iso = new Date(`${raw}T23:59:59+08:00`).toISOString();
  if (Number.isNaN(new Date(iso).getTime())) throw new Error(`到期时间无效：${raw}`);
  return iso;
}

const rows = parseCsv(readFileSync(inputPath, 'utf8'));
if (rows.length < 2) {
  console.error('输入文件没有数据行');
  process.exit(1);
}

const header = rows[0].map((h) => h.trim().toLowerCase());
const col = (...names) => header.findIndex((h) => names.includes(h));
const emailIdx = col('邮箱', 'email', 'e-mail');
const nickIdx = col('昵称', 'nickname', 'name', '姓名');
const roleIdx = col('角色', 'role');
const expiresIdx = col('到期', '到期时间', 'expires', 'expiresat', 'expiry');
if (emailIdx < 0 || nickIdx < 0) {
  console.error('表头需包含「邮箱 / email」和「昵称 / nickname」两列');
  process.exit(1);
}

const config = buildConfig(createEnv());
const db = openDatabase(config.dbPath);
const accounts = createAccountService(db, config);

const out = [];
let created = 0;
for (const row of rows.slice(1)) {
  const email = normalizeUsername(row[emailIdx]);
  const nickname = String(row[nickIdx] ?? '').trim();
  const role = String(roleIdx >= 0 ? row[roleIdx] ?? '' : '').trim() || defaultRole;
  const expiresInput = String(expiresIdx >= 0 ? row[expiresIdx] ?? '' : '').trim() || defaultExpires;
  if (!email) continue;
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    out.push([email, nickname, role, '', '', 'invalid-email']);
    continue;
  }
  if (!['viewer', 'admin'].includes(role)) {
    out.push([email, nickname, role, '', '', 'invalid-role']);
    continue;
  }
  let expiresAt = null;
  try {
    expiresAt = parseExpiry(expiresInput);
  } catch (err) {
    out.push([email, nickname, role, '', '', `invalid-expiry:${err.message}`]);
    continue;
  }
  if (role === 'viewer' && !expiresAt) {
    out.push([email, nickname, role, '', '', 'expiry-required']);
    continue;
  }
  const password = makePassword();
  const result = await accounts.createAccount({
    username: email,
    password,
    role,
    displayName: nickname || email,
    note: '批量开通',
    expiresAt,
    createdBy: 'bulk-script',
    source: 'manual',
  });
  if (result.ok) {
    created += 1;
    out.push([email, nickname, role, password, expiresAt ?? '', 'created']);
  } else if (result.code === 'USERNAME_TAKEN') {
    out.push([email, nickname, role, '', expiresAt ?? '', 'exists']);
  } else {
    out.push([email, nickname, role, '', expiresAt ?? '', `failed:${result.code}`]);
  }
}

const lines = ['email,nickname,role,password,expiresAt,note'];
for (const r of out) lines.push(r.map(csvCell).join(','));
writeFileSync(outputPath, `\uFEFF${lines.join('\n')}\n`, 'utf8');

console.log(`完成：新建 ${created} 个，共处理 ${out.length} 条。`);
console.log(`结果（含明文口令）已写入：${outputPath} —— 发信后请删除该文件。`);
db.close();
