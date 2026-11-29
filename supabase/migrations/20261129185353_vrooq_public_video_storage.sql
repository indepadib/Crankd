-- Public social videos only. Private documents must never be stored here.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vrooq-post-videos','vrooq-post-videos',true,15728640,array['video/mp4','video/webm','video/quicktime']::text[]);
create policy vrooq_post_videos_owner_insert on storage.objects for insert to authenticated
with check (bucket_id = 'vrooq-post-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy vrooq_post_videos_owner_delete on storage.objects for delete to authenticated
using (bucket_id = 'vrooq-post-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy vrooq_post_videos_owner_select on storage.objects for select to authenticated
using (bucket_id = 'vrooq-post-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
