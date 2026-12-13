import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { waitUntil } from '@vercel/functions';
import { sql, init } from '../../lib/db.js';
import { json } from '../../lib/session.js';
import { addRole, dm } from '../../lib/discord.js';

const reply = (data) => json({ type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE, data: { flags: 64, ...data } });
const isStaff = (i) => !!process.env.DISCORD_STAFF_ROLE_ID && !!i.member?.roles?.includes(process.env.DISCORD_STAFF_ROLE_ID);

export async function POST(request) {
  const raw = await request.text();
  const sig = request.headers.get('x-signature-ed25519');
  const ts = request.headers.get('x-signature-timestamp');
  if (!sig || !ts || !(await verifyKey(raw, sig, ts, process.env.DISCORD_PUBLIC_KEY))) {
    return new Response('Bad signature', { status: 401 });
  }
  const i = JSON.parse(raw);
  if (i.type === InteractionType.PING) return json({ type: InteractionResponseType.PONG });
  await init();
  if (i.type === InteractionType.MESSAGE_COMPONENT) return decide(i);
  if (i.type === InteractionType.APPLICATION_COMMAND) return command(i);
  return new Response('Unsupported', { status: 400 });
}

// Approve and Deny buttons on the staff message
async function decide(i) {
  const [, action, rawId] = String(i.data.custom_id).split(':');
  const id = Number(rawId);
  if (!Number.isInteger(id) || !['approve', 'deny'].includes(action)) return reply({ content: 'Unknown action.' });
  if (!isStaff(i)) return reply({ content: 'Only staff can review applications.' });

  const status = action === 'approve' ? 'Approved' : 'Denied';
  const rows = await sql`update applications set status = ${status}, reviewer = ${i.member.user.id}, reviewed_at = now()
    where id = ${id} and status = 'Pending' returning member_id, track`;
  if (!rows.length) return reply({ content: 'This application was already reviewed.' });
  const a = rows[0];
  if (status === 'Approved') await sql`update members set status = 'Approved' where id = ${a.member_id}`;

  // Role and DM run after the response so Discord's 3 second limit is never hit
  waitUntil((async () => {
    try {
      if (status === 'Approved' && process.env.DISCORD_MEMBER_ROLE_ID) await addRole(a.member_id, process.env.DISCORD_MEMBER_ROLE_ID);
      await dm(a.member_id, status === 'Approved'
        ? `Your Florence District application (${a.track}) was approved. Welcome to the District.`
        : `Your Florence District application (${a.track}) was denied. Open a ticket in the Discord if you have questions.`);
    } catch (e) { console.error(e); }
  })());

  const embed = { ...i.message.embeds[0], color: status === 'Approved' ? 0x57f287 : 0xed4245,
    footer: { text: `${status} by ${i.member.user.username}` } };
  return json({ type: InteractionResponseType.UPDATE_MESSAGE, data: { embeds: [embed], components: [] } });
}

async function command(i) {
  const name = i.data.name;
  if (name === 'mystatus') {
    const uid = i.member?.user?.id || i.user?.id;
    const [a] = await sql`select id, track, status from applications where member_id = ${uid} order by id desc limit 1`;
    return reply({ content: a ? `Application #${a.id} (${a.track}): ${a.status}` : 'No application on file. Apply on the website.' });
  }
  if (!isStaff(i)) return reply({ content: 'Staff only.' });
  if (name === 'applications') {
    const rows = await sql`select id, member_id, track from applications where status = 'Pending' order by id limit 10`;
    const [{ n }] = await sql`select count(*)::int as n from applications where status = 'Pending'`;
    return reply({ content: n ? `${n} pending\n` + rows.map((r) => `#${r.id}  <@${r.member_id}>  ${r.track}`).join('\n') : 'No pending applications.' });
  }
  if (name === 'lookup') {
    const uid = i.data.options?.[0]?.value;
    const rows = await sql`select id, track, status, created from applications where member_id = ${uid} order by id desc limit 5`;
    return reply({ content: rows.length ? rows.map((r) => `#${r.id}  ${r.track}  ${r.status}  ${new Date(r.created).toISOString().slice(0, 10)}`).join('\n') : 'No applications for that member.' });
  }
  return reply({ content: 'Unknown command.' });
}
