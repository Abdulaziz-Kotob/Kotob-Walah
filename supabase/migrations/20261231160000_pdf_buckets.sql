-- Two places for PDF files from the admin: one for articles, one for "stories I read".
-- Private: only admins may upload, open, list or delete. PDF only, up to 50 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('article-pdfs', 'article-pdfs', false, 52428800, array['application/pdf']),
  ('story-pdfs', 'story-pdfs', false, 52428800, array['application/pdf']);
create policy "admins see pdfs" on storage.objects for select to authenticated
  using (bucket_id in ('article-pdfs', 'story-pdfs') and (select public.is_admin()));
create policy "admins upload pdfs" on storage.objects for insert to authenticated
  with check (bucket_id in ('article-pdfs', 'story-pdfs') and (select public.is_admin()));
create policy "admins delete pdfs" on storage.objects for delete to authenticated
  using (bucket_id in ('article-pdfs', 'story-pdfs') and (select public.is_admin()));
