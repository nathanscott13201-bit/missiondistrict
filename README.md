# The Florence District: Vercel deploy

Static site in `public/`, serverless API in `api/`, Neon Postgres for data, and a Discord bot that runs on Vercel through interactions (buttons and slash commands, no always-on process).

## 1. Discord application
1. discord.com/developers > New Application.
2. **General Information**: copy the Application ID (DISCORD_CLIENT_ID) and Public Key (DISCORD_PUBLIC_KEY).
3. **OAuth2**: copy the Client Secret. Add the Redirect URL `https://YOUR-DOMAIN/api/auth/discord/callback`.
4. **Bot**: Reset Token and copy it (DISCORD_BOT_TOKEN).
5. Invite the bot (replace CLIENT_ID):
   `https://discord.com/oauth2/authorize?client_id=CLIENT_ID&scope=bot%20applications.commands&permissions=268453888`
6. In your server, put the bot's role above the member role it hands out, and copy the IDs for your server, the staff applications channel, the staff role and the member role (Developer Mode > right click > Copy ID).

## 2. Database
Vercel dashboard > Storage > add Neon Postgres (or create one at neon.tech) and copy the connection string into DATABASE_URL. Tables are created automatically on first use.

## 3. Deploy
1. Push this folder to GitHub and import it in Vercel (Framework preset: Other).
2. Add every variable from `.env.example` under Settings > Environment Variables, then redeploy.
3. Register the slash commands once from your machine:
   `node --env-file=.env scripts/register-commands.mjs`
4. Developer Portal > General Information > **Interactions Endpoint URL**: `https://YOUR-DOMAIN/api/discord/interactions`. Discord verifies it when you save.

## How applications work
- A member logs in with Discord and submits the Join form. One pending application per member.
- The bot posts it to the staff channel with Approve and Deny buttons.
- Staff click a button: the database updates, the message locks with who decided, the applicant gets a DM, and approved members get the member role if DISCORD_MEMBER_ROLE_ID is set.
- Slash commands: `/applications` (pending queue, staff), `/lookup member` (history, staff), `/mystatus` (anyone, private reply).
- Only people with DISCORD_STAFF_ROLE_ID can use the buttons and staff commands.

The bot shows as offline in the member list because it uses interactions instead of a gateway connection. It still responds to everything above.
