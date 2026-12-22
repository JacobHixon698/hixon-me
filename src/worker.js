// Serves /api/status for the dots on hixon.me. Everything else is a static file from ./site.
const SITES = {
  sure: 'https://sure.hixon.me/',
  proxmox: 'https://proxmox.hixon.me/',
  'pi-hole': 'https://pi-hole.hixon.me/',
};
const CACHE_SECONDS = 60;
const TIMEOUT_MS = 5000;

// 'up' the service answered, 'down' it did not, 'unknown' we only reached the Cloudflare login page
export async function check(url, env) {
  const headers = { 'User-Agent': 'hixon-status' };
  if (env.ACCESS_CLIENT_ID && env.ACCESS_CLIENT_SECRET) {
    headers['CF-Access-Client-Id'] = env.ACCESS_CLIENT_ID;
    headers['CF-Access-Client-Secret'] = env.ACCESS_CLIENT_SECRET;
  }
  try {
    const res = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
    await res.body?.cancel();
    if ((res.headers.get('location') ?? '').includes('cloudflareaccess.com')) return 'unknown';
    return res.status >= 500 ? 'down' : 'up'; // a stopped tunnel or app gives 502 or 530
  } catch {
    return 'down';
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/status') return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });

    // One round of checks a minute at most, however many people visit
    const key = new Request(new URL('/api/status', url.origin));
    const cached = await caches.default.match(key);
    if (cached) return cached;

    const names = Object.keys(SITES);
    const results = await Promise.all(names.map((name) => check(SITES[name], env)));
    const sites = Object.fromEntries(names.map((name, i) => [name, results[i]]));
    console.log(JSON.stringify({ event: 'status', sites }));

    const res = Response.json({ checked: new Date().toISOString(), sites }, { headers: { 'Cache-Control': `public, max-age=${CACHE_SECONDS}` } });
    ctx.waitUntil(caches.default.put(key, res.clone()));
    return res;
  },
};
