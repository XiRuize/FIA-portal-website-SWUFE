/**
 * 极简 SMTP 发信（仅用于「注册成功」通知邮件）。
 *
 * 站点坚持零运行时第三方依赖，因此这里直接用 `node:tls` 说 SMTP：
 * 163 邮箱走 465 端口 SSL，AUTH LOGIN。只支持纯文本正文，够用即可。
 *
 * 配置来自 server/.env：
 *   SMTP_HOST=smtp.163.com  SMTP_PORT=465
 *   SMTP_USER=researchfia@163.com
 *   SMTP_PASS=<163 授权密码>     ← 只放环境变量，绝不入库
 *   SMTP_FROM=（可选，默认同 SMTP_USER）
 */
import tls from 'node:tls';

function createReplyReader(socket) {
  let buffer = '';
  const lines = [];
  let wake = null;

  socket.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      lines.push(buffer.slice(0, idx).replace(/\r$/, ''));
      buffer = buffer.slice(idx + 1);
    }
    if (wake) {
      const resolve = wake;
      wake = null;
      resolve();
    }
  });

  /** 读一条完整 SMTP 响应（多行响应以「250-」续行，最后一行是「250 」） */
  async function readReply() {
    const collected = [];
    for (;;) {
      if (!lines.length) {
        await new Promise((resolve) => {
          wake = resolve;
        });
        continue;
      }
      const line = lines.shift();
      collected.push(line);
      if (/^\d{3} /.test(line)) {
        return { code: Number(line.slice(0, 3)), text: collected.join('\n') };
      }
    }
  }

  return { readReply };
}

const encodeHeader = (value) => `=?UTF-8?B?${Buffer.from(String(value), 'utf8').toString('base64')}?=`;

function buildMime({ from, to, subject, text }) {
  const body = Buffer.from(text, 'utf8')
    .toString('base64')
    .replace(/(.{76})/g, '$1\r\n');
  return [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    body,
  ].join('\r\n');
}

/**
 * @param {object} config 后端配置（smtpHost / smtpPort / smtpUser / smtpPass / smtpFrom）
 * @param {{ to: string, subject: string, text: string }} mail
 */
export function sendMail(config, { to, subject, text }) {
  if (!config.smtpPass) {
    return Promise.reject(new Error('SMTP_PASS 未配置'));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      if (err) reject(err);
      else resolve(true);
    };

    const socket = tls.connect(
      {
        host: config.smtpHost,
        port: config.smtpPort,
        servername: config.smtpHost,
      },
      () => {}
    );
    socket.on('error', (err) => finish(err));
    const timer = setTimeout(() => finish(new Error('SMTP 超时')), 20_000);
    const reader = createReplyReader(socket);

    const send = async (line) => {
      socket.write(`${line}\r\n`);
      return reader.readReply();
    };

    (async () => {
      let reply = await reader.readReply();
      if (reply.code !== 220) throw new Error(`SMTP 拒绝连接：${reply.text}`);

      reply = await send('EHLO fia-portal.local');
      if (reply.code !== 250) throw new Error(`EHLO 失败：${reply.text}`);

      reply = await send('AUTH LOGIN');
      if (reply.code !== 334) throw new Error(`AUTH 失败：${reply.text}`);

      reply = await send(Buffer.from(config.smtpUser, 'utf8').toString('base64'));
      if (reply.code !== 334) throw new Error(`AUTH 用户失败：${reply.text}`);

      reply = await send(Buffer.from(config.smtpPass, 'utf8').toString('base64'));
      if (reply.code !== 235) throw new Error(`AUTH 口令失败：${reply.text}`);

      reply = await send(`MAIL FROM:<${config.smtpFrom}>`);
      if (reply.code !== 250) throw new Error(`MAIL FROM 失败：${reply.text}`);

      reply = await send(`RCPT TO:<${to}>`);
      if (reply.code !== 250 && reply.code !== 251) throw new Error(`RCPT TO 失败：${reply.text}`);

      reply = await send('DATA');
      if (reply.code !== 354) throw new Error(`DATA 失败：${reply.text}`);

      socket.write(`${buildMime({ from: config.smtpFrom, to, subject, text })}\r\n.\r\n`);
      reply = await reader.readReply();
      if (reply.code !== 250) throw new Error(`发送失败：${reply.text}`);

      try {
        socket.write('QUIT\r\n');
      } catch {
        /* 忽略 */
      }
      finish();
    })().catch((err) => finish(err));
  });
}

/** 注册成功邮件正文（账号 = 邮箱，密码为本人注册时填写的口令） */
export function buildRegisterMailText({ email, password, siteUrl }) {
  return `亲爱的同学：

您好！感谢您加入西南财经大学金融投资协会（FIA）。您在协会网站的账号已注册成功。

  网站登录地址：${siteUrl}
  您的账号（邮箱）：${email}
  您的密码：${password}

使用方式：
  1. 在连接协会 VPN 的设备上打开上面的登录地址；
  2. 使用上述邮箱与密码登录；登录后可在右上角查看账号状态或退出。

请妥善保管账号信息，切勿转发他人。如遇任何问题，可直接回复本邮件。

以研究立身，以投资会友。FIA 大家庭与你同在！

西南财经大学金融投资协会`;
}

export { buildMime };
