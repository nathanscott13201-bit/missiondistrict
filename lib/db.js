import { neon } from '@neondatabase/serverless';

export const sql = neon(process.env.DATABASE_URL);

let ready;
// Creates the tables the first time a function instance runs.
export const init = () =>
  (ready ??= (async () => {
    await sql`create table if not exists members(
      id text primary key, username text, web_id text unique,
      status text default 'Pending', department text, rank text, created timestamptz default now())`;
    await sql`create table if not exists applications(
      id serial primary key, member_id text, discord text, roblox text, age int, track text, about text,
      status text default 'Pending', reviewer text, message_id text, channel_id text,
      created timestamptz default now(), reviewed_at timestamptz)`;
    await sql`alter table applications add column if not exists roblox text`;
  })().catch((e) => { ready = null; throw e; }));
