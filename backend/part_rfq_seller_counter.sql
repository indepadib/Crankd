-- Apply after 10_morocco_parts_rfq.sql.
-- Counts work to do, not read receipts. Uses the caller's existing row policies.
create or replace function public.count_pending_seller_rfqs()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::integer
  from public.part_requests r
  where r.status = 'open'
    and r.buyer_id <> (select auth.uid())
    and not exists (
      select 1 from public.part_quotes q
      where q.request_id = r.id
        and q.seller_id = (select auth.uid())
    );
$$;

revoke all on function public.count_pending_seller_rfqs() from public, anon;
grant execute on function public.count_pending_seller_rfqs() to authenticated;
notify pgrst, 'reload schema';
