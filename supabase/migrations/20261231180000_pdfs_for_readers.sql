-- An article or a story may carry a PDF that every reader can open. Uploading, listing and deleting stay with the admins.
-- Applied BEFORE the new site is published. Both buckets were empty when they were opened to readers.
alter table public.articles add column pdf text check (pdf ~ '^https://' and char_length(pdf) <= 500);
grant insert (pdf), update (pdf) on public.articles to authenticated;
update storage.buckets set public = true where id in ('article-pdfs', 'story-pdfs');
