interface Env {
  GITHUB_OAUTH_ID: string;
  GITHUB_OAUTH_SECRET: string;
  GITHUB_REPO_PRIVATE: string;
  GITHUB_ALLOWED_USERNAME: string;
  CMS_ORIGIN: string;
}

const STATE_COOKIE = 'thekhbr_oauth_state';
const COOKIE_MAX_AGE = 600;

function randomState(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function cookieValue(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return undefined;

  const item = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return item?.slice(name.length + 1);
}

function responseHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  return headers;
}

function errorResponse(message: string, status: number): Response {
  return new Response(message, { status, headers: responseHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }) });
}

function callbackResponse(status: 'success' | 'error', payload: { token?: string; message?: string }, cmsOrigin: string): Response {
  const originJson = JSON.stringify(new URL(cmsOrigin).origin);
  const result = status === 'success'
    ? `authorization:github:success:${JSON.stringify({ token: payload.token ?? '', provider: 'github' })}`
    : `authorization:github:error:${JSON.stringify(payload.message ?? 'تعذر إكمال تسجيل الدخول.')}`;
  const resultJson = JSON.stringify(result).replace(/</g, '\\u003c');

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CMS authorization</title></head>
<body><p id="status">Connecting to TheKhbr CMS…</p><script>
  const origin = ${originJson};
  const result = ${resultJson};
  const parent = window.opener;
  const status = document.getElementById('status');

  if (!parent || parent.closed) {
    status.textContent = 'The CMS window could not be reached. Close this window and try again from the CMS.';
  } else {
    let completed = false;
    const timeout = setTimeout(() => {
      if (completed) return;
      window.removeEventListener('message', receiveHandshake);
      status.textContent = 'The CMS did not respond. Check that you opened the CMS at its configured site address, then try again.';
    }, 15000);

    function receiveHandshake(event) {
      if (event.source !== parent || event.origin !== origin || event.data !== 'authorizing:github') return;
      completed = true;
      clearTimeout(timeout);
      window.removeEventListener('message', receiveHandshake);
      parent.postMessage(result, origin);
      status.textContent = 'Authorization complete. Returning to TheKhbr CMS…';
      setTimeout(() => window.close(), 100);
    }

    window.addEventListener('message', receiveHandshake);
    parent.postMessage('authorizing:github', origin);
  }
</script></body></html>`;

  return new Response(html, {
    headers: responseHeaders({
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      'Set-Cookie': `${STATE_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
    }),
  });
}

function handleAuth(request: Request, env: Env, url: URL): Response {
  const provider = url.searchParams.get('provider');
  if (provider !== 'github') return errorResponse('Unsupported provider', 400);
  if (!env.GITHUB_OAUTH_ID || !env.GITHUB_OAUTH_SECRET) return errorResponse('OAuth is not configured', 503);

  const state = randomState();
  const callback = new URL('/callback?provider=github', url.origin);
  const scope = env.GITHUB_REPO_PRIVATE === 'true' ? 'repo,user' : 'public_repo,user';
  const authorize = new URL('https://github.com/login/oauth/authorize');
  authorize.searchParams.set('client_id', env.GITHUB_OAUTH_ID);
  authorize.searchParams.set('redirect_uri', callback.toString());
  authorize.searchParams.set('scope', scope);
  authorize.searchParams.set('state', state);

  const headers = responseHeaders({
    'Set-Cookie': `${STATE_COOKIE}=${state}; Path=/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
    Location: authorize.toString(),
  });
  return new Response(null, { status: 302, headers });
}

async function handleCallback(request: Request, env: Env, url: URL): Promise<Response> {
  const provider = url.searchParams.get('provider');
  if (provider !== 'github') return errorResponse('Unsupported provider', 400);

  const githubError = url.searchParams.get('error');
  if (githubError) return callbackResponse('error', { message: 'تعذر إكمال تسجيل الدخول إلى GitHub.' }, env.CMS_ORIGIN);

  const code = url.searchParams.get('code');
  const receivedState = url.searchParams.get('state');
  const savedState = cookieValue(request, STATE_COOKIE);
  if (!code || !receivedState || !savedState || receivedState !== savedState) {
    return errorResponse('OAuth state validation failed', 400);
  }

  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_OAUTH_ID,
      client_secret: env.GITHUB_OAUTH_SECRET,
      code,
      redirect_uri: new URL('/callback?provider=github', url.origin).toString(),
    }),
  });

  if (!tokenResponse.ok) return callbackResponse('error', { message: 'رفض GitHub إكمال تسجيل الدخول.' }, env.CMS_ORIGIN);
  const tokenData = (await tokenResponse.json()) as { access_token?: unknown; error?: string };
  if (typeof tokenData.access_token !== 'string' || tokenData.access_token.length === 0) {
    return callbackResponse('error', { message: 'لم يصل رمز دخول صالح من GitHub.' }, env.CMS_ORIGIN);
  }

  if (!env.GITHUB_ALLOWED_USERNAME) {
    return callbackResponse('error', { message: 'لم يتم إعداد الحساب المصرح له بلوحة الإدارة.' }, env.CMS_ORIGIN);
  }

  const userResponse = await fetch('https://api.github.com/user', {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${tokenData.access_token}`,
      'User-Agent': 'thekhbr-cms-auth',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!userResponse.ok) {
    return callbackResponse('error', { message: 'تعذر التحقق من حساب GitHub.' }, env.CMS_ORIGIN);
  }

  const githubUser = (await userResponse.json()) as { login?: unknown };
  if (typeof githubUser.login !== 'string' || githubUser.login.toLowerCase() !== env.GITHUB_ALLOWED_USERNAME.toLowerCase()) {
    return callbackResponse('error', { message: 'هذا الحساب غير مصرح له بدخول لوحة الإدارة.' }, env.CMS_ORIGIN);
  }

  return callbackResponse('success', { token: tokenData.access_token }, env.CMS_ORIGIN);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'GET') return errorResponse('Method not allowed', 405);

    if (url.pathname === '/auth') return handleAuth(request, env, url);
    if (url.pathname === '/callback') return handleCallback(request, env, url);
    if (url.pathname === '/') {
      return new Response('TheKhbr CMS authentication proxy', {
        headers: responseHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }),
      });
    }
    return errorResponse('Not found', 404);
  },
};
