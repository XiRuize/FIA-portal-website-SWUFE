#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把批量生成的账号口令表逐封发送给成员（163 邮箱 SMTP）。

用法（在能访问外网的机器上执行；口令表是上一步 bulk-viewer-accounts.mjs 的输出）：

    export FIA_SMTP_PASS='<163 邮箱授权密码>'
    python3 deploy/ops/send-account-emails.py accounts.csv --dry-run
    python3 deploy/ops/send-account-emails.py accounts.csv

安全：
- 授权密码只从环境变量 FIA_SMTP_PASS 读取，不出现在命令行参数或文件里；
- 脚本不会把明文口令打印到终端；
- 发送完成后请删除 accounts.csv。
"""
from __future__ import annotations

import argparse
import csv
import os
import smtplib
import ssl
import sys
import time
from datetime import date, datetime
from email.message import EmailMessage
from pathlib import Path

SMTP_HOST = "smtp.163.com"
SMTP_PORT = 465
FROM_ADDR = "researchfia@163.com"
SUBJECT = "【西南财经大学金融投资协会】您的网站账号已开通"


def fmt_expiry(value: str) -> str:
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).strftime("%Y-%m-%d")
    except ValueError:
        return value


def role_label(role: str) -> str:
    return {"admin": "管理员", "viewer": "浏览成员"}.get(role or "viewer", "浏览成员")


def build_message(nickname: str, email: str, password: str, expires_at: str, role: str = "viewer") -> EmailMessage:
    expiry = fmt_expiry(expires_at) if expires_at else ""
    expiry_text = f"有效期至 {expiry}" if expiry else "长期有效"
    text = f"""亲爱的 {nickname} 同学：

您好！感谢您加入西南财经大学金融投资协会（FIA）。协会网站（仅限 VPN 内网访问）的账号已为您开通，信息如下：

  账号（邮箱）：{email}
  昵称：{nickname}
  账号类型：{role_label(role)}
  初始密码：{password}
  {expiry_text}

使用方式：
  1. 连接协会提供的 VPN；
  2. 打开 http://10.78.0.1:8080/ （朱红版：http://10.78.0.1:8080/v2/）；
  3. 使用上方账号与初始密码登录，首次登录后请及时修改密码。

请妥善保管账号信息，切勿转发他人。如遇任何问题，可直接回复本邮件。

以研究立身，以投资会友。FIA 大家庭与你同在！

西南财经大学金融投资协会
{date.today().strftime('%Y 年 %m 月 %d 日')}
"""
    html = f"""<div style="font-family:-apple-system,'Segoe UI','Microsoft YaHei',sans-serif;font-size:14px;color:#1f1f1f;line-height:1.8">
  <p>亲爱的 <strong>{nickname}</strong> 同学：</p>
  <p>您好！感谢您加入西南财经大学金融投资协会（FIA）。协会网站（仅限 VPN 内网访问）的账号已为您开通，信息如下：</p>
  <table cellpadding="8" cellspacing="0" style="border-collapse:collapse;background:#faf5f5;border:1px solid #e7c7c7">
    <tr><td style="color:#8c6b6b">账号（邮箱）</td><td><strong>{email}</strong></td></tr>
    <tr><td style="color:#8c6b6b">昵称</td><td>{nickname}</td></tr>
    <tr><td style="color:#8c6b6b">账号类型</td><td>{role_label(role)}</td></tr>
    <tr><td style="color:#8c6b6b">初始密码</td><td><strong style="font-family:Consolas,monospace;font-size:15px">{password}</strong></td></tr>
    <tr><td style="color:#8c6b6b">有效期</td><td>{'至 ' + expiry if expiry else '长期有效'}</td></tr>
  </table>
  <p>使用方式：</p>
  <ol>
    <li>连接协会提供的 VPN；</li>
    <li>打开 <a href="http://10.78.0.1:8080/">http://10.78.0.1:8080/</a>（朱红版：<a href="http://10.78.0.1:8080/v2/">/v2/</a>）；</li>
    <li>使用上方账号与初始密码登录，首次登录后请及时修改密码。</li>
  </ol>
  <p>请妥善保管账号信息，切勿转发他人。如遇任何问题，可直接回复本邮件。</p>
  <p style="color:#9B2827;font-weight:bold">以研究立身，以投资会友。FIA 大家庭与你同在！</p>
  <p>西南财经大学金融投资协会<br>{date.today().strftime('%Y 年 %m 月 %d 日')}</p>
</div>"""

    msg = EmailMessage()
    msg["From"] = FROM_ADDR
    msg["To"] = email
    msg["Subject"] = SUBJECT
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    return msg


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("csv_path", help="bulk-viewer-accounts.mjs 输出的账号表")
    parser.add_argument("--dry-run", action="store_true", help="只演练，不真正发信")
    parser.add_argument("--limit", type=int, default=0, help="只处理前 N 条")
    parser.add_argument("--delay", type=float, default=1.2, help="每封之间间隔秒数")
    args = parser.parse_args()

    password = os.environ.get("FIA_SMTP_PASS", "")
    if not password and not args.dry_run:
        print("缺少 FIA_SMTP_PASS（163 邮箱授权密码）", file=sys.stderr)
        return 1

    rows = []
    with Path(args.csv_path).open("r", encoding="utf-8-sig", newline="") as fh:
        for row in csv.DictReader(fh):
            if row.get("note") == "created" and row.get("password"):
                rows.append(row)
    if args.limit:
        rows = rows[: args.limit]
    if not rows:
        print("没有可发送的记录（只发送 note=created 的行）")
        return 0

    if args.dry_run:
        for row in rows:
            msg = build_message(row["nickname"], row["email"], "******", row.get("expiresAt", ""), row.get("role", "viewer"))
            print(f"[dry-run] {row['email']} | {row['nickname']} | {msg['Subject']}")
        print(f"共 {len(rows)} 封（演练）")
        return 0

    context = ssl.create_default_context()
    sent = failed = 0
    with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=context, timeout=30) as smtp:
        smtp.login(FROM_ADDR, password)
        for index, row in enumerate(rows, start=1):
            msg = build_message(row["nickname"], row["email"], row["password"], row.get("expiresAt", ""), row.get("role", "viewer"))
            try:
                smtp.send_message(msg)
                sent += 1
                print(f"[{index}/{len(rows)}] 已发送 → {row['email']}")
            except Exception as exc:  # 单封失败不中断整批
                failed += 1
                print(f"[{index}/{len(rows)}] 发送失败 → {row['email']}: {type(exc).__name__}: {exc}")
            time.sleep(args.delay)

    print(f"完成：成功 {sent} 封，失败 {failed} 封。")
    return 0 if failed == 0 else 2


if __name__ == "__main__":
    raise SystemExit(main())
