-- "Stories I read": books by others, each with its cover and the publisher's comment. They live beside the articles,
-- so the same rules hold: only admins write, everyone reads, and readers comment through reviews.article_id.
-- Applied BEFORE the new site is published: the articles already there keep working.
alter table public.articles
  add column kind text not null default 'article' check (kind in ('article', 'story')),
  add column author text not null default '' check (char_length(author) <= 200),
  add column cover text check (char_length(cover) <= 500);
-- a comment on a book may be short; an article may not. A story always has its cover.
alter table public.articles drop constraint articles_body_check;
alter table public.articles add constraint articles_body_check check (char_length(btrim(body)) >= case when kind = 'story' then 2 else 20 end and char_length(body) <= 20000);
alter table public.articles add constraint articles_story_cover_check check (kind = 'article' or cover is not null);
grant insert (kind, author, cover), update (author, cover) on public.articles to authenticated;
