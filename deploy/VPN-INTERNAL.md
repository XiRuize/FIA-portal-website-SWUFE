# VPN 内网上线（独立账号模式）

> 适用：已有交接包部署的 ECS（`/opt/fia-portal` + `/etc/fia-portal` + OpenVPN）。
> 不涉及公网 80/443、域名备案和 certbot —— 主站只在 VPN 内通过 `10.78.0.1:8080` 访问。

## 0. 这一版和交接包线上版的区别

| | 交接包线上（VPN 身份模式） | 本仓库（独立账号模式） |
| --- | --- | --- |
| 身份 | 连上 VPN 即识别，`/api/auth/login` 返回 410 | 账号 + 口令 + Cookie 会话 |
| 账号管理 | 无（管理接口被禁用） | 后台「账号管理」可用 |
| 后端 | 30 个文件（含 `/api/content`、`/api/my/files`） | **已对齐为同一套** 30 个文件 |
| 前端 | 仅朱红版 `dist/` | `dist/`（原版）+ `dist-v2/`（朱红版，`/v2/`） |

上线后访问：

- `http://10.78.0.1:8080/` 第一套（原版）
- `http://10.78.0.1:8080/v2/` 第二套（朱红版）
- `http://www.fia2002.cn/` 仍由系统 Nginx 的 VPN 侧 80 端口转发到 8080

安全组保持现状：**UDP 51820 + SSH**，不要把 80/443/18780 开到公网。

## 1. 备份（必做）

```bash
sudo cp -a /opt/fia-portal /root/backup-fia-portal-$(date +%F)
sudo cp -a /etc/fia-portal /root/backup-fia-config-$(date +%F)
sudo cp /var/lib/fia-portal/fia.db /root/backup-fia-db-$(date +%F).db
sudo cp /etc/systemd/system/fia-portal-backend.service /root/backup-fia-portal-backend.service
readlink -f /opt/fia-portal/current | sudo tee /root/backup-fia-current.txt
```

## 2. 构建（在 ECS 上或本地构建后上传）

ECS 上（需要 Node 22 + pnpm）：

```bash
cd /tmp && rm -rf fia-src
git clone https://github.com/XiRuize/FIA-portal-website-SWUFE.git fia-src
cd fia-src
pnpm install --frozen-lockfile
pnpm build:all
```

> 只上传产物也可以：`dist/`、`dist-v2/`、`server/`（含 `src`、`scripts`、`data/content-seed.json`）。

## 3. 替换发布文件

```bash
sudo cp -a /opt/fia-portal/current /opt/fia-portal/releases/$(date +%Y%m%d-%H%M%S)-before-accounts
sudo rm -rf /opt/fia-portal/current/dist /opt/fia-portal/current/dist-v2 /opt/fia-portal/current/server/src /opt/fia-portal/current/server/scripts
sudo cp -a /tmp/fia-src/dist /opt/fia-portal/current/dist
sudo cp -a /tmp/fia-src/dist-v2 /opt/fia-portal/current/dist-v2
sudo cp -a /tmp/fia-src/server/src /opt/fia-portal/current/server/src
sudo cp -a /tmp/fia-src/server/scripts /opt/fia-portal/current/server/scripts
sudo cp -a /tmp/fia-src/server/data/content-seed.json /opt/fia-portal/current/server/data/
sudo chown -R fia-portal:fia-portal /opt/fia-portal/current
```

> 数据库、素材都在 `/var/lib/fia-portal`，不在 `current` 里，不受影响。

## 4. 切到独立账号模式

从后端 systemd 单元里删掉这两行环境变量（它们来自交接包的 VPN 身份模式）：

```bash
sudo sed -i '/Environment=PUBLIC_BROWSING=true/d; /Environment=VPN_IDENTITY_PATH=/d' \
  /etc/systemd/system/fia-portal-backend.service
sudo systemctl daemon-reload
```

`/etc/fia-portal/portal.env` 保持原有内容即可，确认其中有：

```ini
SEED_ADMIN_USERNAME=...
SEED_ADMIN_PASSWORD=...
FINGERPRINT_SECRET=...
# 自助注册后的通知邮件（163 邮箱授权密码，只放这里）
SMTP_HOST=smtp.163.com
SMTP_PORT=465
SMTP_USER=researchfia@163.com
SMTP_PASS=<163 邮箱授权密码>
PUBLIC_SITE_URL=http://www.fia2002.cn/
# 注册账号默认有效期（天，默认 730）
REGISTER_TTL_DAYS=730
```

`COOKIE_SECURE` 在 VPN 内是 HTTP，保持 `false`（不要改成 true）。

## 5. Nginx 增加 /v2/ 入口

```bash
sudo cp /tmp/fia-src/deploy/vpn-nginx.conf /etc/fia-portal/nginx.conf
sudo nginx -t -c /etc/fia-portal/nginx.conf
sudo systemctl restart fia-openvpn-web     # 或交接包中实际管理 8080 Nginx 的服务名
```

配置里已包含 `/`（`dist/`）和 `/v2/`（`dist-v2/`）两套入口，以及 `/api/` → `127.0.0.1:18780`。

> 若你的 Nginx 配置在别处（例如 `/etc/nginx/sites-available/`），只需把 `location /v2/` 与 `location /v2/assets/` 两段拷过去。

## 6. 建库 / 播种 / 扫素材

```bash
cd /opt/fia-portal/current/server
sudo -u fia-portal env $(grep -v '^#' /etc/fia-portal/portal.env | xargs) node scripts/seed.mjs
sudo -u fia-portal env $(grep -v '^#' /etc/fia-portal/portal.env | xargs) node scripts/bootstrap-content.mjs
sudo -u fia-portal env $(grep -v '^#' /etc/fia-portal/portal.env | xargs) node scripts/scan-resources.mjs
```

`seed.mjs` / `bootstrap-content.mjs` 都是幂等的：已有账号和内容不会被覆盖。

## 7. 重启与验证

```bash
sudo systemctl restart fia-portal-backend
sudo systemctl status fia-portal-backend fia-openvpn-web --no-pager
curl --noproxy '*' -fsS http://10.78.0.1:8080/healthz
curl --noproxy '*' -o /dev/null -w '%{http_code}\n' http://10.78.0.1:8080/
curl --noproxy '*' -o /dev/null -w '%{http_code}\n' http://10.78.0.1:8080/v2/
```

然后在**已连 VPN 的设备**上：

1. 打开 `http://10.78.0.1:8080/#/login`，用 `SEED_ADMIN_USERNAME / SEED_ADMIN_PASSWORD` 登录；
2. 首页轮播、历史沿革、资料库应能看到内容（v1 与 v2 同源，来自 `/api/content/*`）；
3. 打开 `http://10.78.0.1:8080/v2/#/account`，应显示账号名与「我的文件」；
4. 打开「栏目与网站管理」，确认能进入后台发内容/管理账号。

## 8. 页脚联系方式（已有库需要补一次）

新的 `content-seed.json` 里已经写入：

```ini
contact_address=成都市温江区柳台大道555号（西南财经大学柳林校区）
                成都市青羊区光华村街55号（西南财经大学光华校区）
contact_email=researchfia@163.com
contact_wechat=西财金投
```

已有数据库不会自动覆盖。补法二选一：

- 登录后台 →「站点设置」里改 `contact_address / contact_email / contact_wechat`；
- 或运行（把 `$DB` 换成 `/var/lib/fia-portal/fia.db`）：

```bash
sudo -u fia-portal node --input-type=module -e "
import { DatabaseSync } from 'node:sqlite';
const db=new DatabaseSync('/var/lib/fia-portal/fia.db');
const set=(k,v)=>db.prepare('UPDATE settings SET value=? WHERE key=?').run(v,k);
set('contact_address','成都市温江区柳台大道555号（西南财经大学柳林校区）\n成都市青羊区光华村街55号（西南财经大学光华校区）');
set('contact_email','researchfia@163.com'); set('contact_wechat','西财金投');
console.log('ok');
"
```

## 9. 账号发放

切到独立账号模式后：

- 管理员账号 = `portal.env` 里的 `SEED_ADMIN_*`（首次由 `seed.mjs` 写入；登录后建议改密）；
- **成员自助注册（默认）**：连上 VPN 的成员打开登录页 →「用邮箱注册」→
  填邮箱 / 昵称 / 密码 → 系统立即建号并自动登录，同时把「登录地址 / 账号 / 密码」
  发到该邮箱（163 SMTP）。注册账号默认有效期 730 天（`REGISTER_TTL_DAYS`）；
- 管理员/批量账号：后台「账号管理」创建，或 `scripts/bulk-viewer-accounts.mjs`；
- 自助申请（手机号）与管理员审批仍然保留，作为兜底。

## 10. 回退

```bash
sudo rm -rf /opt/fia-portal/current
sudo cp -a /opt/fia-portal/releases/<备份时间戳>-before-accounts /opt/fia-portal/current
# 恢复原 systemd 单元与 nginx 配置后
sudo systemctl daemon-reload && sudo systemctl restart fia-portal-backend fia-openvpn-web
```

> 切回 VPN 身份模式只需把 `PUBLIC_BROWSING=true` 与 `VPN_IDENTITY_PATH=/run/fia-portal-identity/peers.json`
> 两行加回后端单元；但独立账号登录会再次被禁用（410）。
