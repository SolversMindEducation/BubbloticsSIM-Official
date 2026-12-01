/* INTO THE DEEP PASS for signed-in developers and beta testers.
   The game sends the player's Supabase sign-in token here. This checks it with Supabase, reads the player's role
   from their profile, and if it is 'developer' or 'beta' sets a signed cookie (bb_itd) that middleware.js accepts
   for /itd/ (developers get the live Into the Deep, beta testers the beta build's) and for /beta/ (POST ?to=beta).
   Needs these environment variables on the Vercel project:
     SUPABASE_URL and SUPABASE_ANON_KEY (or the NEXT_PUBLIC_ / PUBLISHABLE names the Supabase integration adds)
     ITD_SECRET  any long random text; the same value signs and checks the cookie */
const crypto = require('crypto');

function sign(payload, secret) { return crypto.createHmac('sha256', secret).update(payload).digest('hex'); }

module.exports = async function (req, res) {
  const env = process.env;
  const url = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  const secret = env.ITD_SECRET || '';
  const out = (code, o, cookie) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); if (cookie) res.setHeader('Set-Cookie', cookie); res.end(JSON.stringify(o)); };
  if (req.method !== 'POST') return out(405, { error: 'POST only' });
  if (!url || !key || !secret) return out(503, { error: 'Into the Deep passes are not set up on this server (SUPABASE_URL, SUPABASE_ANON_KEY and ITD_SECRET are needed).' });
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return out(401, { error: 'Sign in first.' });
  try {
    const u = await fetch(url + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
    if (!u.ok) return out(401, { error: 'Your sign-in has expired. Sign in again.' });
    const user = await u.json();
    const p = await fetch(url + '/rest/v1/profiles?select=role&id=eq.' + encodeURIComponent(user.id), { headers: { apikey: key, Authorization: 'Bearer ' + token } });
    const rows = p.ok ? await p.json() : [];
    const role = rows[0] && rows[0].role;
    if (role !== 'developer' && role !== 'beta') return out(403, { error: 'This is for beta testers and developers.' });
    const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
    const payload = role + '.' + exp + '.' + user.id;
    const cookie = 'bb_itd=' + payload + '.' + sign(payload, secret) + '; Path=/; Max-Age=' + 7 * 24 * 3600 + '; HttpOnly; Secure; SameSite=Lax';
    const beta = /[?&]to=beta(&|$)/.test(req.url || '');
    return out(200, { ok: true, role, go: beta ? '/beta/' : role === 'beta' ? '/beta/itd/' : '/itd/' }, cookie);
  } catch (e) {
    return out(502, { error: 'Could not reach the account server.' });
  }
};
