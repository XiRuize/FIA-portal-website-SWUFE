import { readFileSync } from 'node:fs';

// Only the local root-owned bridge writes this minimal snapshot. Never trust a
// browser-supplied name or cookie as a VPN identity.
export function vpnIdentity(req, ctx) {
  try {
    const remote = req.socket.remoteAddress?.replace(/^::ffff:/, '');
    const forwarded = req.headers['x-forwarded-for'];
    const ip = ctx.trustProxy && (remote === '127.0.0.1' || remote === '::1')
      ? String(forwarded ?? '').trim() : remote;
    if (!/^10\.78\.0\.\d{1,3}$/.test(ip ?? '')) return null;
    const snapshot = JSON.parse(readFileSync(ctx.config.vpnIdentityPath, 'utf8'));
    const age = Date.now() - Number(snapshot.generatedAt);
    if (!Number.isFinite(age) || age < -5000 || age > 45000) return null;
    const peer = snapshot.peers?.[ip];
    if (!peer || !/^web_[a-f0-9]{24}$/.test(peer.id) || !peer.name) return null;
    const capabilities = ['canViewRestricted', 'canViewProductions', 'canManageResources'];
    return { authenticated: true, session: { expires_at: null }, account: {
      id: Number.parseInt(peer.id.slice(4, 16), 16), username: peer.id, displayName: peer.name,
      grade: peer.grade ?? '', department: peer.department ?? '',
      role: 'viewer', note: '', expiresAt: null, revokedAt: null,
      expired: false, active: true, remainingSec: null, createdAt: '',
      capabilities, source: 'vpn', avatar: '',
    }};
  } catch { return null; }
}
