import { readFileSync, readdirSync } from "node:fs";
export async function migrateFixture(db) {
  await db.exec(`
create role service_role;create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users on delete cascade,created_at timestamptz default now(),updated_at timestamptz default now(),not_after timestamptz);
create table auth.mfa_factors(user_id uuid references auth.users on delete cascade,status text);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
grant usage on schema auth to authenticated;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant insert,select,delete on storage.objects to authenticated;
create publication supabase_realtime;
`);
  const dir = "supabase/migrations/";
  for (const f of readdirSync(dir).sort())
    await db.exec(readFileSync(dir + f, "utf8"));
}
