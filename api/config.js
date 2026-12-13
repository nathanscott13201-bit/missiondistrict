import { json } from '../lib/session.js';
export const GET = () => json({ discord: process.env.DISCORD_INVITE || '' });
