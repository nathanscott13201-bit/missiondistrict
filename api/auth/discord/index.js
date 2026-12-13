import { OAUTH, cookie, randomHex } from '../../../lib/session.js';

export function GET() {
  const state = randomHex(16);
  const url = 'https://discord.com/oauth2/authorize?' + new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID, response_type: 'code',
    redirect_uri: process.env.DISCORD_REDIRECT_URI, scope: 'identify', state,
  });
  return new Response(null, { status: 302, headers: { Location: url, 'Set-Cookie': cookie(OAUTH, state, 600) } });
}
