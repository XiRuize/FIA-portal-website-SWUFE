# 账号发放（邮箱账号 · 批量建号 · 群发邮件）

适用于「独立账号模式」的线上站点：账号 = 成员邮箱，昵称 = 显示名（`displayName`）。

## 流程

1. 收集邮箱：准备一个 CSV（UTF-8），至少包含 `邮箱` 与 `昵称` 两列
   （表头也接受 `email` / `nickname`），可另加 `角色`（`admin` / `viewer`）与
   `到期`（`YYYY-MM-DD` 或 `永久`），还可加 `姓名 / 部门 / 年级` 便于核对。

   - 普通成员：角色留空或 `viewer`，到期填日期（如 `2027-07-31`）；
   - 管理员：角色填 `admin`；`永久` 表示长期有效，否则填到期日期。

2. 批量建号（在服务器 `server/` 目录、与线上同库的环境下执行）：

   ```bash
   cd /opt/fia-portal/current/server
   sudo -u fia-portal env $(grep -v '^#' /etc/fia-portal/portal.env | xargs) \
     node scripts/bulk-viewer-accounts.mjs people.csv accounts.csv
   ```

   - 行内 `角色` / `到期` 优先；命令行也可用 `--role=admin --expires=2028-12-14` 兜底；
   - 已存在的账号会跳过（`note=exists`），不会重置口令；
   - 输出 `accounts.csv` 含**明文初始口令**，只用于发信，发完即删；
   - 口令为 10 位随机字母数字，首次登录后提示成员自行改密。

3. 群发邮件（163 邮箱，授权密码只走环境变量）：

   ```bash
   export FIA_SMTP_PASS='<163 授权密码>'
   python3 deploy/ops/send-account-emails.py accounts.csv --dry-run   # 先演练
   python3 deploy/ops/send-account-emails.py accounts.csv             # 正式发送
   ```

   - 只发送 `note=created` 的行；
   - 邮件主题：`【西南财经大学金融投资协会】您的网站账号已开通`；
   - 正文包含账号（邮箱）、昵称、初始口令、有效期、登录方式，落款「FIA 大家庭与你同在」；
   - 发完请删除 `accounts.csv`；`FIA_SMTP_PASS` 不要写进任何文件。

## 注意

- 账号名规则：有效邮箱地址（自动转小写），或 3-32 位字母数字 `._-`；
- 临时账号必须设置到期时间，过期自动失效，后台可一键延长/重置/吊销；
- 同一成员如果之前用手机号开过账号，需要人工确认是否停用旧账号；
- 授权密码在聊天/终端里出现过就当作已泄露，发放完成后建议在 163 邮箱设置里重置一次。
