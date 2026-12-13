import { sql, init } from '../../../lib/db.js';
import { OAUTH, SESSION, cookie, getCookie, randomHex, sign } from '../../../lib/session.js';

export async function GET(request) {
  const url = new URL(request.url);
  const state = url.searchParams.get('state');
  const code = url.searchParams.get('code');
  if (!state || !code || state !== getCookie(request, OAUTH)) return new Response('Invalid sign-in state', { status: 400 });
  try {
    const t = await (await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID, client_secret: process.env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code', code, redirect_uri: process.env.DISCORD_REDIRECT_URI,
      }),
    })).json();
    if (!t.access_token) throw new Error('token');
    const u = await (await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: 'Bearer ' + t.access_token },
    })).json();
    if (!u.id) throw new Error('user');

    await init();
    await sql`insert into members(id, username, web_id) values(${u.id}, ${u.username}, ${'FD-' + randomHex(4).toUpperCase()})
      on conflict (id) do update set username = excluded.username`;

    const headers = new Headers({ Location: '/#account' });
    headers.append('Set-Cookie', cookie(SESSION, await sign({ uid: u.id }), 7 * 86400));
    headers.append('Set-Cookie', cookie(OAUTH, '', 0));
    return new Response(null, { status: 302, headers });
  } catch (e) {
    console.error(e);
    return new Response('Discord sign-in failed', { status: 502 });
  }
}
