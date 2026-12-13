import { SignJWT, jwtVerify } from 'jose';

const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);
export const SESSION = 'fd_session';
export const OAUTH = 'fd_oauth';

export const sign = (payload, exp = '7d') =>
  new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setExpirationTime(exp).sign(key());

export async function verify(token) {
  try { return (await jwtVerify(token, key())).payload; } catch { return null; }
}

export function getCookie(request, name) {
  const pair = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  return pair ? pair.slice(name.length + 1) : null;
}

export const cookie = (name, value, maxAge) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

export async function currentUser(request) {
  const token = getCookie(request, SESSION);
  const p = token && (await verify(token));
  return p?.uid || null;
}

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

export const randomHex = (bytes) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
