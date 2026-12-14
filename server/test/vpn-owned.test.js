import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createApp } from '../src/app.js';
import { buildConfig, createEnv } from '../src/lib/env.js';
import { runScan } from '../src/lib/scan.js';

test('VPN identities, public browsing, owner-only file lifecycle and spoof protection', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'fia-vpn-owned-'));
  const materials = path.join(dir, 'materials');
  mkdirSync(path.join(materials, '研发部内部资料'), { recursive: true });
  writeFileSync(path.join(materials, '研发部内部资料', '历史.pdf'), '%PDF-1.4 historical');
  const identityPath = path.join(dir, 'identity.json');
  const peers = {
    '10.78.0.2': { id: 'web_' + 'a'.repeat(24), name: '甲同学', grade: '2025', department: '研发部' },
    '10.78.0.3': { id: 'web_' + 'b'.repeat(24), name: '乙同学' },
  };
  const snapshot = (age = 0) => writeFileSync(identityPath, JSON.stringify({ generatedAt: Date.now() - age, peers }));
  snapshot();
  const config = buildConfig(createEnv({ envFile: path.join(dir, 'none'), processEnv: {
    DB_PATH: path.join(dir, 'test.db'), MATERIALS_DIR: materials,
    RESOURCE_META_PATH: path.join(dir, 'meta.json'), PUBLIC_BROWSING: 'true',
    VPN_IDENTITY_PATH: identityPath, TRUST_PROXY: 'true', PORT: '0',
  }}));
  const app = createApp({ config, newsSources: [], logger: () => {} });
  runScan(app.db, { materialsDir: materials });
  const server = await app.listen(0, '127.0.0.1');
  const base = `http://127.0.0.1:${server.address().port}`;
  async function call(url, ip, method = 'GET', body, extra = {}) {
    const response = await fetch(base + url, { method, headers: { ...(ip ? { 'X-Forwarded-For': ip } : {}), ...extra }, body });
    const text = await response.text();
    let json; try { json = JSON.parse(text); } catch { json = null; }
    return { status: response.status, data: json?.data, text };
  }
  try {
    const me = await call('/api/auth/me', '10.78.0.2');
    assert.equal(me.data.account.displayName, '甲同学');
    assert.equal(me.data.account.source, 'vpn');
    assert.equal(me.data.expiresInSec, null);
    assert.equal((await call('/api/auth/me', '10.78.0.2, 10.78.0.3')).data.authenticated, false);
    const list = await call('/api/resources?restricted=1');
    assert.equal(list.status, 200);
    assert.equal(list.data.items.length, 1);
    const historicalId = list.data.items[0].id;
    assert.equal(list.data.items[0].accessLevel, 'public');
    assert.equal((await call(`/api/resources/${historicalId}/preview`)).status, 200);
    assert.equal((await call(`/api/resources/${historicalId}/like`, null, 'POST')).status, 200);
    assert.equal((await call(`/api/my/files/${historicalId}`, '10.78.0.2', 'DELETE')).status, 403);
    assert.equal((await call('/api/auth/login', '10.78.0.2', 'POST', '{}')).status, 410);
    const query = new URLSearchParams({ fileName: '测试.pdf', categoryDir: '成员上传资料', displayCategory: '研报', accessLevel: 'public', owner: peers['10.78.0.3'].id });
    const uploadUrl = '/api/admin/resources/upload?' + query;
    assert.equal((await call(uploadUrl, null, 'POST', '%PDF-no')).status, 401);
    const uploaded = await call(uploadUrl, '10.78.0.2', 'POST', '%PDF-original');
    assert.equal(uploaded.status, 201, uploaded.text);
    const id = uploaded.data.item.id;
    assert.equal((await call('/api/my/files', '10.78.0.2')).data.items.length, 1);
    assert.equal((await call('/api/my/files', '10.78.0.3')).data.items.length, 0);
    for (const [url, method, body] of [
      [`/api/admin/resources/${id}`, 'PATCH', JSON.stringify({ title: '越权' })],
      [`/api/my/files/${id}?fileName=test.pdf`, 'PUT', '%PDF-evil'],
      [`/api/my/files/${id}`, 'DELETE', undefined],
    ]) assert.equal((await call(url, '10.78.0.3', method, body)).status, 403);
    assert.equal((await call(`/api/admin/resources/${id}`, '10.78.0.2', 'PATCH', JSON.stringify({ title: '我的新标题' }))).status, 200);
    assert.equal((await call(`/api/my/files/${id}?fileName=test.txt`, '10.78.0.2', 'PUT', 'wrong type')).status, 400);
    assert.equal((await call(`/api/my/files/${id}?fileName=test.pdf`, '10.78.0.2', 'PUT', '%PDF-updated')).status, 200);
    assert.equal((await call(`/api/resources/${id}/download`)).text, '%PDF-updated');
    assert.equal((await call(uploadUrl, '10.78.0.2', 'POST', 'bad', { Origin: 'https://evil.example' })).status, 403);
    assert.equal((await call('/api/admin/resources/rescan', '10.78.0.2', 'POST')).status, 403);
    snapshot(60000);
    assert.equal((await call('/api/auth/me', '10.78.0.2')).data.authenticated, false);
    assert.equal((await call(`/api/my/files/${id}`, '10.78.0.2', 'DELETE')).status, 401);
    snapshot();
    assert.equal((await call(`/api/my/files/${id}`, '10.78.0.2', 'DELETE')).status, 200);
    assert.equal((await call(`/api/resources/${id}`)).status, 404);
    assert.equal((await call('/api/my/files', '10.78.0.2')).data.items.length, 0);
  } finally {
    await new Promise(resolve => server.close(resolve)); app.close(); rmSync(dir, { recursive: true, force: true });
  }
});
