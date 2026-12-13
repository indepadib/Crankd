begin;

-- The existing dealership listing is public, but these identifiers are not catalog fields.
create table if not exists public.listing_private_details (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  details jsonb not null
);
alter table public.listing_private_details enable row level security;
revoke all on public.listing_private_details from public, anon, authenticated;
grant select on public.listing_private_details to authenticated;
drop policy if exists listing_private_owner_read on public.listing_private_details;
create policy listing_private_owner_read on public.listing_private_details for select to authenticated
  using (exists (select 1 from public.listings as l where l.id = listing_id and l.seller_id = (select auth.uid())));

create or replace function public.detach_listing_private_details()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  payload jsonb;
  hidden jsonb;
begin
  if new.description is null or left(ltrim(new.description), 1) <> '{' then return new; end if;
  begin
    payload := new.description::jsonb;
  exception when invalid_text_representation then
    return new;
  end;
  if not (payload ?| array['vin','vehicleId']) then return new; end if;

  hidden := jsonb_strip_nulls(jsonb_build_object(
    'vin', nullif(payload ->> 'vin', ''),
    'vehicleId', nullif(payload ->> 'vehicleId', '')
  ));
  if hidden <> '{}'::jsonb then
    insert into public.listing_private_details as existing (listing_id, details)
    values(new.id, hidden)
    on conflict (listing_id) do update set details = existing.details || excluded.details;
  end if;
  new.description := (payload - 'vin' - 'vehicleId')::text;
  return new;
end;
$$;
revoke all on function public.detach_listing_private_details() from public, anon, authenticated;
-- A deferred FK lets the BEFORE INSERT trigger keep the private fields for the new row.
alter table public.listing_private_details alter constraint listing_private_details_listing_id_fkey deferrable initially deferred;
drop trigger if exists detach_listing_private_details on public.listings;
create trigger detach_listing_private_details before insert or update of description on public.listings
  for each row execute function public.detach_listing_private_details();
update public.listings set description = description
  where ltrim(description) like '{%' and description ~ '"(vin|vehicleId)"[[:space:]]*:';

revoke insert, update, delete, truncate, trigger on public.listings from public, anon;
revoke truncate, trigger on public.listings from authenticated;

drop policy if exists "Listings are public" on public.listings;
create policy "Listings are public" on public.listings for select to anon, authenticated
  using (status = 'active' or seller_id = (select auth.uid()));

drop policy if exists "Users can insert listings" on public.listings;
create policy "Users can insert listings" on public.listings for insert to authenticated
  with check (seller_id = (select auth.uid()) and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');

drop policy if exists "Sellers can update own listings" on public.listings;
create policy "Sellers can update own listings" on public.listings for update to authenticated
  using (seller_id = (select auth.uid()) and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false')
  with check (seller_id = (select auth.uid()));

drop policy if exists "Sellers can delete own listings" on public.listings;
create policy "Sellers can delete own listings" on public.listings for delete to authenticated
  using (seller_id = (select auth.uid()) and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');

commit;
