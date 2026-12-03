import { next } from '@vercel/functions';

export const config = {
  matcher: '/:path*',
};

const REALM = 'FCA Walkthrough';

function unauthorized() {
  return new Response('Password required', {
    status: 401,
    headers: { 'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"` },
  });
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default function middleware(request) {
  const password = process.env.WALKTHROUGH_PASSWORD;
  if (!password) {
    return new Response('WALKTHROUGH_PASSWORD is not set for this project', { status: 500 });
  }

  const header = request.headers.get('authorization') || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme !== 'Basic' || !encoded) return unauthorized();

  let decoded = '';
  try {
    decoded = atob(encoded);
  } catch {
    return unauthorized();
  }
  // Username is ignored; only the password is checked
  const supplied = decoded.slice(decoded.indexOf(':') + 1);
  if (!safeEqual(supplied, password)) return unauthorized();

  return next();
}
