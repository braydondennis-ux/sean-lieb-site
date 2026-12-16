// Forwards website leads to GoHighLevel so the webhook URL stays server-side.
// Env: GHL_WEBHOOK_URL (Netlify, functions scope).
const ALLOWED_ORIGINS = [/^https:\/\/www\.seanlieb\.com$/, /^https:\/\/seanlieb\.com$/, /^https:\/\/[a-z0-9-]+--sean-lieb-cre\.netlify\.app$/];
const FIELDS = ['full_name', 'first_name', 'last_name', 'email', 'phone', 'interest', 'message', 'source'];

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const origin = req.headers.get('origin') || '';
  if (!ALLOWED_ORIGINS.some((re) => re.test(origin))) return new Response('Forbidden', { status: 403 });
  let data;
  try { data = await req.json(); } catch { return new Response('Bad request', { status: 400 }); }
  if (!data || typeof data !== 'object') return new Response('Bad request', { status: 400 });
  if (data.healthcheck === true) return Response.json({ ok: true, check: true, configured: !!process.env.GHL_WEBHOOK_URL });
  if (data.hp) return Response.json({ ok: true }); // honeypot filled: drop quietly
  const payload = {};
  for (const k of FIELDS) if (typeof data[k] === 'string') payload[k] = data[k].trim().slice(0, 5000);
  if (!payload.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) return new Response('Invalid email', { status: 400 });
  const hook = process.env.GHL_WEBHOOK_URL;
  if (!hook) return new Response('Not configured', { status: 500 });
  try {
    const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 });
  } catch {
    return Response.json({ ok: false }, { status: 502 });
  }
};

export const config = { path: '/api/lead' };
