import { sql, init } from '../lib/db.js';
import { currentUser, json } from '../lib/session.js';

export async function GET(request) {
  const uid = await currentUser(request);
  if (!uid) return json({ error: 'login' }, 401);
  await init();
  const [m] = await sql`select * from members where id = ${uid}`;
  if (!m) return json({ error: 'login' }, 401);
  const [a] = await sql`select status from applications where member_id = ${uid} order by id desc limit 1`;
  return json({ username: m.username, discord: m.username, webId: m.web_id, status: m.status,
    department: m.department, rank: m.rank, application: a?.status ?? null });
}
