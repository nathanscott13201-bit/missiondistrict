import { sql, init } from '../lib/db.js';
import { currentUser, json } from '../lib/session.js';
import { sendStaffMessage, staffPayload } from '../lib/discord.js';

export async function POST(request) {
  const uid = await currentUser(request);
  if (!uid) return json({ error: 'login' }, 401);
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  const discord = String(b.discord || '').trim().slice(0, 64);
  const roblox = String(b.roblox || '').trim().slice(0, 64);
  const about = String(b.about || '').trim().slice(0, 1500);
  const track = String(b.track || '').trim().slice(0, 32);
  const age = parseInt(b.age, 10);
  if (!discord || !roblox || !about || !track || !(age > 0 && age < 120)) return json({ error: 'invalid' }, 400);

  await init();
  const open = await sql`select 1 from applications where member_id = ${uid} and status = 'Pending' limit 1`;
  if (open.length) return json({ error: 'pending' }, 409);

  const [a] = await sql`insert into applications(member_id, discord, roblox, age, track, about)
    values(${uid}, ${discord}, ${roblox}, ${age}, ${track}, ${about}) returning id`;
  const [m] = await sql`select web_id from members where id = ${uid}`;
  try {
    const msg = await sendStaffMessage(staffPayload({ id: a.id, uid, discord, roblox, age, track, about, webId: m?.web_id }));
    await sql`update applications set message_id = ${msg.id}, channel_id = ${msg.channel_id} where id = ${a.id}`;
  } catch (e) { console.error('Could not post to staff channel', e); }
  return json({ ok: true, id: a.id });
}
