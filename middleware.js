import { next } from '@vercel/functions';

export const config = {
  matcher: '/:path*',
};

const COOKIE = 'wt_auth';
const LOGIN_PATH = '/__login';
const MAX_AGE = 60 * 60 * 12; // 12 hours

async function tokenFor(password) {
  const data = new TextEncoder().encode('fca-walkthrough:' + password);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return '';
}

function loginPage(error) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Password required</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAFAFC;color:#2B2A29;font-family:"Poppins",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .card{width:min(400px,92vw);background:#fff;border-radius:12px;box-shadow:0 8px 24px 0 rgba(0,52,107,.12);overflow:hidden}
  .top{height:8px;background:#00346B}
  .in{padding:28px 28px 32px}
  h1{margin:0 0 8px;font-size:22px;line-height:1.3;font-weight:600;color:#00346B}
  p{margin:0 0 20px;font-size:14px;line-height:22px;color:#727271}
  label{display:block;font-size:14px;font-weight:500;margin-bottom:6px}
  input{width:100%;height:44px;border:1px solid #D0D5DD;border-radius:8px;padding:0 12px;font:inherit;font-size:16px}
  input:focus{outline:none;border-color:#00346B;box-shadow:0 0 0 3px rgba(102,169,217,.45)}
  .err{color:#DF252A;font-size:13px;margin:8px 0 0}
  button{margin-top:20px;width:100%;height:44px;border:0;border-radius:999px;background:#00346B;color:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer}
  button:hover{background:#004A91}
</style>
</head>
<body>
  <form class="card" method="POST" action="${LOGIN_PATH}">
    <div class="top"></div>
    <div class="in">
      <h1>Password required</h1>
      <p>Enter the password to view this walkthrough.</p>
      <label for="pw">Password</label>
      <input id="pw" name="password" type="password" autocomplete="current-password" autofocus required>
      ${error ? '<p class="err">Incorrect password. Try again.</p>' : ''}
      <button type="submit">Continue</button>
    </div>
  </form>
</body>
</html>`;
  return new Response(html, {
    status: 401,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export default async function middleware(request) {
  const password = process.env.WALKTHROUGH_PASSWORD;
  if (!password) {
    return new Response('WALKTHROUGH_PASSWORD is not set for this project', { status: 500 });
  }
  const expected = await tokenFor(password);
  const url = new URL(request.url);

  if (url.pathname === LOGIN_PATH && request.method === 'POST') {
    let supplied = '';
    try {
      const form = await request.formData();
      supplied = String(form.get('password') || '');
    } catch {
      return loginPage(true);
    }
    if (!safeEqual(await tokenFor(supplied), expected)) return loginPage(true);
    return new Response(null, {
      status: 303,
      headers: {
        location: '/',
        'set-cookie': `${COOKIE}=${expected}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  if (safeEqual(readCookie(request, COOKIE), expected)) return next();
  return loginPage(false);
}
