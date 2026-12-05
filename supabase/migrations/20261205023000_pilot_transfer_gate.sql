-- Keep the legacy transfer surface inactive during the pilot.
-- Apply to an isolated Supabase database before a controlled rollout.
do $pilot$
begin
  if pg_catalog.to_regprocedure('public.process_vehicle_transfer(uuid,uuid,text)') is not null then
    execute $definition$
      create or replace function public.process_vehicle_transfer(
        p_vehicle_id uuid,
        p_buyer_id uuid,
        p_transfer_token text
      ) returns jsonb
      language sql
      security invoker
      set search_path = ''
      as $inactive$
        select pg_catalog.jsonb_build_object('success', false, 'code', 'TRANSFER_UNAVAILABLE')
      $inactive$
    $definition$;
    execute 'revoke all privileges on function public.process_vehicle_transfer(uuid, uuid, text) from public, anon, authenticated, service_role';
  end if;

  if pg_catalog.to_regclass('public.transfer_tokens') is not null then
    execute 'revoke all privileges on table public.transfer_tokens from public, anon, authenticated, service_role';
  end if;
end;
$pilot$;
