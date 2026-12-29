-- Run as the migration owner, never through the public Supabase Data API.
create schema if not exists mlw;
revoke all on schema mlw from public;
create table mlw.installations (
 id uuid primary key default gen_random_uuid(),
 credential text not null unique,
 nickname text not null default '',
 trusted boolean not null default false,
 paused boolean not null default false,
 created timestamptz not null default now(),
 updated timestamptz not null default now(),
 profile jsonb not null default '{}'
);
create table mlw.sessions (
 id uuid primary key,
 installation uuid not null references mlw.installations(id),
 tab uuid not null,
 device jsonb not null,
 started timestamptz not null default now(),
 seen timestamptz not null default now(),
 activity timestamptz not null default now(),
 hidden boolean not null,
 ended timestamptz,
 reason text check(reason in ('timeout','logout','pagehide','paused','reconnect')),
 seq bigint not null,
 unique(installation,id)
);
create index live_sessions on mlw.sessions(seen) where ended is null;
create index installation_history on mlw.sessions(installation,started desc);
create table mlw.intervals(
 session uuid references mlw.sessions(id),
 since timestamptz not null,
 until_time timestamptz not null,
 primary key(session,since),
 check(until_time>since)
);
create index recent_intervals on mlw.intervals(until_time);
create table mlw.events (
 installation uuid not null,
 id uuid not null,
 session uuid not null,
 kind text not null,
 occurred timestamptz not null,
 received timestamptz not null default now(),
 changes jsonb not null,
 primary key(installation,id),
 foreign key (installation,session) references mlw.sessions(installation,id)
);
create index player_events on mlw.events(installation,received desc);
create index timeline on mlw.events(received desc);
create table mlw.commands(
 id uuid primary key,
 installation uuid not null references mlw.installations(id),
 operator text not null,
 created timestamptz not null default now(),
 operation text not null check(operation in ('money','crystals','gift','rename','trust','pause')),
 amount integer not null,
 detail text not null,
 note text not null,
 status text not null check(status in ('pending','applied','rejected')),
 confirmed timestamptz,
 result jsonb
);
create index command_queue on mlw.commands(installation,status,created);
create table mlw.audit (
 id bigint generated always as identity primary key,
 created timestamptz not null default now(),
 actor text not null,
 action text not null,
 target uuid,
 details jsonb not null default '{}'
);
create table mlw.admin_sessions(
 digest text primary key,
 actor text not null,
 expires timestamptz not null,
 touched timestamptz not null default now()
);
create table mlw.mfa_steps(actor text primary key, step bigint not null);
do $$
declare t text;
begin
 foreach t in array array['installations','sessions','intervals','events','commands','audit','admin_sessions','mfa_steps'] loop
 execute format('alter table mlw.%I enable row level security',t);
 end loop;
end $$;
revoke all on all tables in schema mlw from public;
-- Explicitly revoke Supabase default roles when present.
do $$
declare r text;
begin
 foreach r in array array['anon','authenticated','service_role'] loop
 if exists(select from pg_roles where rolname=r) then
 execute format('revoke all on schema mlw from %I',r);
 execute format('revoke all on all tables in schema mlw from %I',r);
 end if;
 end loop;
end $$;