#!/usr/bin/env bash
#
# VPN 内网主站自检（只读，不改任何文件；不会打印口令/密钥）
#
# 用法（在 ECS 上）：
#   sudo bash deploy/verify-vpn.sh | tee /tmp/fia-verify.txt
# 把 /tmp/fia-verify.txt 内容发回来即可。
#
set -uo pipefail

ok() { printf '  [OK] %s\n' "$1"; }
bad() { printf '  [!!] %s\n' "$1"; }
say() { printf '\n===== %s =====\n' "$1"; }

say "0. 基本信息"
date '+%F %T %Z'
hostname
readlink -f /opt/fia-portal/current

say "1. 服务状态"
for s in fia-openvpn fia-openvpn-agent fia-openvpn-web fia-portal-backend; do
  st="$(systemctl is-active "$s" 2>/dev/null || true)"
  [ "$st" = "active" ] && ok "$s active" || bad "$s ${st:-missing}"
done

say "2. 发布目录"
for f in dist/index.html dist-v2/index.html server/src/app.js server/scripts/bulk-viewer-accounts.mjs; do
  [ -e "/opt/fia-portal/current/$f" ] && ok "$f" || bad "缺少 $f"
done

say "3. Nginx 配置"
if nginx -t -c /etc/fia-portal/nginx.conf >/dev/null 2>&1; then ok "nginx -t 通过"; else bad "nginx -t 失败"; nginx -t -c /etc/fia-portal/nginx.conf 2>&1 | tail -3; fi
grep -q 'location /v2/' /etc/fia-portal/nginx.conf && ok "已配置 /v2/" || bad "配置里没有 /v2/"

say "4. 内网入口（10.78.0.1:8080）"
for path in /healthz / /v2/; do
  code="$(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' --max-time 8 "http://10.78.0.1:8080$path" || echo 000)"
  [ "$code" = "200" ] && ok "$path -> $code" || bad "$path -> $code"
done

say "5. 后端接口（经内网入口）"
health="$(curl --noproxy '*' -s --max-time 8 http://10.78.0.1:8080/api/health)"
echo "  /api/health: $health"
echo "$health" | grep -q '"version":"1.0.0"' && ok "账号模式（version 1.0.0）" || bad "version 不是 1.0.0（可能仍是 VPN 身份模式）"

echo "  文章列表:"
curl --noproxy '*' -s --max-time 8 -X POST -H 'Content-Type: application/json' -d '{}' \
  http://10.78.0.1:8080/api/content/articles/list | head -c 160; echo

echo "  站点设置（联系方式）:"
curl --noproxy '*' -s --max-time 8 -X POST -H 'Content-Type: application/json' -d '{}' \
  http://10.78.0.1:8080/api/content/settings/list \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const j=JSON.parse(s);const m=Object.fromEntries((j.data?.outputList||[]).map(r=>[r.setting_key,r.setting_value]));console.log(JSON.stringify({contact_address:m.contact_address||'',contact_email:m.contact_email||'',contact_wechat:m.contact_wechat||''},null,2))}catch(e){console.log('解析失败: '+s.slice(0,200))}})"

say "6. systemd 单元是否还带 VPN 身份开关（应无输出）"
if systemctl cat fia-portal-backend | grep -E 'VPN_IDENTITY_PATH|PUBLIC_BROWSING'; then
  bad "仍带 VPN 身份环境变量，账号登录会被 410 拦截"
else
  ok "已去掉 VPN_IDENTITY_PATH / PUBLIC_BROWSING"
fi

say "7. 环境变量（只显示是否配置）"
E=/etc/fia-portal/portal.env
for k in SEED_ADMIN_USERNAME SEED_ADMIN_PASSWORD FINGERPRINT_SECRET SMTP_USER SMTP_PASS SMTP_HOST PUBLIC_SITE_URL; do
  v="$(grep -E "^${k}=" "$E" 2>/dev/null | head -1 | cut -d= -f2- || true)"
  if [ -n "$v" ]; then ok "$k 已配置"; else bad "$k 未配置"; fi
done
site="$(grep -E '^PUBLIC_SITE_URL=' "$E" 2>/dev/null | head -1 | cut -d= -f2- || true)"
echo "  PUBLIC_SITE_URL=$site"

say "8. 数据库计数"
DBP="$(grep -E '^DB_PATH=' "$E" 2>/dev/null | head -1 | cut -d= -f2- || true)"
[ -n "$DBP" ] || DBP=/var/lib/fia-portal/fia.db
cd /opt/fia-portal/current/server || exit 0
node -e "
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.argv[1], { readOnly: true });
const q = (s) => db.prepare(s).all();
try {
  console.log('  accounts:', JSON.stringify(q('SELECT role, COUNT(*) n FROM accounts GROUP BY role')));
  console.log('  content:', JSON.stringify(q('SELECT kind, COUNT(*) n FROM portal_content GROUP BY kind')));
  console.log('  access_requests:', JSON.stringify(q('SELECT status, COUNT(*) n FROM access_requests GROUP BY status')));
  console.log('  newest accounts:', JSON.stringify(q('SELECT username, role, display_name, expires_at, created_at FROM accounts ORDER BY id DESC LIMIT 5')));
} catch (e) { console.log('  DB 查询失败:', e.message); }
" "$DBP"

say "9. 防火墙 / 监听"
ufw status 2>/dev/null | head -8 || true
ss -lntp 2>/dev/null | grep -E ':(80|8080|18780|8787)\b' || true

say "10. 域名内网入口（www.fia2002.cn:80 → 8080）"
code="$(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' --max-time 8 -H 'Host: www.fia2002.cn' http://10.78.0.1/ || echo 000)"
[ "$code" = "200" ] && ok "www.fia2002.cn:80 -> $code" || bad "www.fia2002.cn:80 -> $code（80 转发未配置则成员需用 :8080）"

printf '\n完成。请把以上输出发回；口令/密钥不会被打印。\n'
