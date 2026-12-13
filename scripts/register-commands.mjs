// Run once after setting .env:  node --env-file=.env scripts/register-commands.mjs
const url = `https://discord.com/api/v10/applications/${process.env.DISCORD_CLIENT_ID}/guilds/${process.env.DISCORD_GUILD_ID}/commands`;
const commands = [
  { name: 'applications', description: 'List pending applications (staff)' },
  { name: 'lookup', description: "Show a member's recent applications (staff)",
    options: [{ type: 6, name: 'member', description: 'Member to look up', required: true }] },
  { name: 'mystatus', description: 'Check your own application status' },
];
const r = await fetch(url, { method: 'PUT', headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(commands) });
console.log(r.status, await r.text());
