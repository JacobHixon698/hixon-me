# hixon.me

- `site/` is the whole website: main page, 404 page, share image, robots.txt and sitemap.
- `src/worker.js` answers `/api/status` for the up or down dots.
- `wrangler.jsonc` is the Cloudflare setup.
- `page-source/` is for editing the pages later. You don't need it to deploy.

## Option A: Cloudflare Workers (the dots work here)

1. In this folder run `npx wrangler login`, then `npx wrangler deploy`. You get a workers.dev test address.
2. Try the page there. Also open `/some-made-up-page` to see the 404.
3. To go live: Cloudflare dashboard > Workers & Pages > hixon-me > Settings > Domains & Routes > add the custom domain `hixon.me`.
   If hixon.me already points at your tunnel, write down that DNS record or tunnel hostname first, then remove it, because both can't use the name. Leave the other subdomains alone.

To undo it, remove the custom domain and put the old record back.

## Option B: your own web server

Copy everything inside `site/` to the web root and make missing pages use `404.html`.
For nginx: `error_page 404 /404.html;`
The dots stay hidden, because nothing answers `/api/status`.

## If the dots don't show on Cloudflare

The checker is only reaching your Cloudflare login page. This is likely on the workers.dev address.

1. Zero Trust > Access controls > Service credentials > Service Tokens > create one.
2. Add a policy with the action **Service Auth** for that token to the Sure, Proxmox and Pi-hole Access apps.
3. Run `npx wrangler secret put ACCESS_CLIENT_ID` and `npx wrangler secret put ACCESS_CLIENT_SECRET`. Never put them in these files.

Results are cached for a minute.
