import { SESSION, cookie, json } from '../../lib/session.js';
export const POST = () => json({ ok: true }, 200, { 'Set-Cookie': cookie(SESSION, '', 0) });
