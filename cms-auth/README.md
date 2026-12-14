# TheKhbr CMS OAuth Worker

This small Cloudflare Worker handles only the GitHub OAuth handshake used by Decap CMS. It does not render site pages or store site content. OAuth state is kept in a short-lived, HttpOnly cookie and checked on callback; the GitHub client secret is supplied as a Worker secret.

## Deploy

1. Create a GitHub OAuth App with homepage `https://auth.thekhbr.top` and callback `https://auth.thekhbr.top/callback`.
2. In the Cloudflare account that manages `thekhbr.top`, set `GITHUB_OAUTH_ID` and `GITHUB_OAUTH_SECRET` as Worker secrets.
3. Run `npm run auth:deploy` from the repository root. The custom domain is configured in `wrangler.jsonc`.
4. If the GitHub repository is private, change `GITHUB_REPO_PRIVATE` to `true` in `wrangler.jsonc` before deploying. Public repositories use the narrower `public_repo` scope.
5. `GITHUB_ALLOWED_USERNAME` in `wrangler.jsonc` is the only GitHub login allowed to complete CMS authentication. It is set to the repository owner, `Ciyoku`; change it to your exact GitHub login if the authorized account differs, then redeploy the Worker.

For local Worker development, copy `.dev.vars.example` to `.dev.vars` and fill in the OAuth credentials. Never commit `.dev.vars` or place the client secret in the website's `public` directory.
