// Serves the static Astro build from ./dist (bound as env.ASSETS), enforces
// https://ujo4eva.fyi as the single canonical origin, and attaches security
// and caching headers.
//
// Domain-level redirects are not supported in _redirects for Workers static
// assets, so the redirect lives here instead. See wrangler.jsonc.

const APEX = "ujo4eva.fyi";

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://w.soundcloud.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://img.youtube.com",
  "font-src 'self'",
  "frame-src https://w.soundcloud.com",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = {
  "Content-Security-Policy": CSP,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "X-Frame-Options": "DENY",
};

const HSTS = "max-age=31536000; includeSubDomains";
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Redirect www -> apex, and plain HTTP -> HTTPS on the Cloudflare edge.
    // Guarding the HTTP redirect with cf-ray keeps `wrangler dev` working
    // locally, where Wrangler rewrites request.url to http://ujo4eva.fyi.
    if (
      url.hostname === `www.${APEX}` ||
      (url.hostname === APEX &&
        url.protocol === "http:" &&
        request.headers.has("cf-ray"))
    ) {
      url.hostname = APEX;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    const response = await env.ASSETS.fetch(request);
    if (response.status === 101) {
      return response;
    }

    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      if (!headers.has(name)) {
        headers.set(name, value);
      }
    }

    if (url.protocol === "https:" && !headers.has("Strict-Transport-Security")) {
      headers.set("Strict-Transport-Security", HSTS);
    }

    if (response.ok && url.pathname.startsWith("/_astro/")) {
      headers.set("Cache-Control", IMMUTABLE_CACHE);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
