const API = 'https://discord.com/api/v10';

export async function bot(path, method = 'GET', body) {
  const r = await fetch(API + path, {
    method,
    headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`Discord ${r.status}: ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

export const sendStaffMessage = (payload) =>
  bot(`/channels/${process.env.DISCORD_APPLICATIONS_CHANNEL_ID}/messages`, 'POST', payload);

export async function dm(userId, content) {
  const ch = await bot('/users/@me/channels', 'POST', { recipient_id: userId });
  return bot(`/channels/${ch.id}/messages`, 'POST', { content });
}

export const addRole = (userId, roleId) =>
  bot(`/guilds/${process.env.DISCORD_GUILD_ID}/members/${userId}/roles/${roleId}`, 'PUT');

// The message staff see, with Approve and Deny buttons
export const staffPayload = (a) => ({
  allowed_mentions: { parse: [] },
  embeds: [{
    title: `Application #${a.id}: ${a.track}`,
    description: a.about.slice(0, 1000),
    color: 0x89cff0,
    fields: [
      { name: 'Applicant', value: `<@${a.uid}>`, inline: true },
      { name: 'Discord', value: a.discord, inline: true },
      { name: 'Roblox', value: a.roblox, inline: true },
      { name: 'Age', value: String(a.age), inline: true },
      { name: 'Web ID', value: a.webId || 'None', inline: true },
    ],
    footer: { text: 'Pending review' },
    timestamp: new Date().toISOString(),
  }],
  components: [{ type: 1, components: [
    { type: 2, style: 3, label: 'Approve', custom_id: `app:approve:${a.id}` },
    { type: 2, style: 4, label: 'Deny', custom_id: `app:deny:${a.id}` },
  ] }],
});
