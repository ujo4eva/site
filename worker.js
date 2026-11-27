// Serves the static Astro build from ./dist (bound as env.ASSETS) and sends
// the www host to the apex, so there is one canonical origin.
//
// Domain-level redirects are not supported in _redirects for Workers static
// assets, so the redirect lives here instead. See wrangler.jsonc.

const APEX = "ujo4eva.fyi";

export default {
  fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname === `www.${APEX}`) {
      url.hostname = APEX;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
