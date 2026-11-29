alter table public.part_listings
  add column wheel_kind text,
  add column wheel_package text,
  add column wheel_diameter_in numeric(4,1),
  add column wheel_width_in numeric(4,1),
  add column wheel_bolt_count smallint,
  add column wheel_pcd_mm numeric(5,1),
  add column wheel_offset_mm numeric(5,1),
  add column wheel_center_bore_mm numeric(5,1);
alter table public.part_listings add constraint part_listings_declared_wheel_specs_check check (
  (wheel_kind is null and wheel_package is null and wheel_diameter_in is null and wheel_width_in is null and wheel_bolt_count is null and wheel_pcd_mm is null and wheel_offset_mm is null and wheel_center_bore_mm is null)
  or
  (category = 'roues' and wheel_kind is not null and wheel_kind in ('rim','complete') and wheel_package is not null and wheel_package in ('single','pair','set4')
   and wheel_diameter_in is not null and wheel_diameter_in between 8 and 30
   and wheel_width_in is not null and wheel_width_in between 3 and 18
   and wheel_bolt_count is not null and wheel_bolt_count between 3 and 10
   and wheel_pcd_mm is not null and wheel_pcd_mm between 75 and 250
   and wheel_offset_mm is not null and wheel_offset_mm between -100 and 150
   and wheel_center_bore_mm is not null and wheel_center_bore_mm between 40 and 160)
);
comment on constraint part_listings_declared_wheel_specs_check on public.part_listings is 'Seller declarations only. Range checks are sanity limits, not engineering fitment verification.';
