-- Optional hosted setup. Run once as migration owner, after the migration.
-- Only grant membership to the private backend database login.
begin;
create role mlw_runtime nologin noinherit nobypassrls;
grant usage on schema mlw to mlw_runtime;
grant select,insert on all tables in schema mlw to mlw_runtime;
grant update on mlw.installations, mlw.sessions, mlw.commands,
  mlw.mfa_steps, mlw.admin_sessions to mlw_runtime;
grant delete on mlw.admin_sessions to mlw_runtime;
grant usage on all sequences in schema mlw to mlw_runtime;
do $$
declare t text;
begin
 foreach t in array array['installations','sessions','intervals','events','commands','audit','admin_sessions','mfa_steps'] loop
   execute format('create policy backend on mlw.%I to mlw_runtime using (true) with check (true)',t);
 end loop;
end $$;
commit;
