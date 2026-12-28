-- Step 1 of 2, applied BEFORE the new site is published. It only adds things, so the old site keeps working.

-- New functions here are open to everyone unless we say otherwise, so each one is closed first and then opened to who needs it.

-- An admin who also typed the code from their phone (aal2). A stolen password alone is not enough.
create function public.is_admin() returns boolean
language sql stable security definer set search_path to '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin from public, anon, authenticated;
grant execute on function public.is_admin to authenticated;

-- Which reviews are mine? Readers no longer see who wrote what, only their own.
create function public.my_reviews() returns setof uuid
language sql stable security definer set search_path to '' as $$
  select r.id from public.reviews r where r.user_id = (select auth.uid());
$$;
revoke execute on function public.my_reviews from public, anon, authenticated;
grant execute on function public.my_reviews to authenticated;

-- What one user wrote, for the admin page.
create function public.user_posts(target uuid)
returns table (id uuid, book_id text, article_id text, stars smallint, body text, name text, gender text, age text, gov text, created_at timestamptz, book_title text)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return query
    select r.id, r.book_id, r.article_id, r.stars, r.body, r.name, r.gender, r.age, r.gov, r.created_at, b.title
    from public.reviews r left join public.books b on b.id = r.book_id
    where r.user_id = target order by r.created_at desc;
end $$;
revoke execute on function public.user_posts from public, anon, authenticated;
grant execute on function public.user_posts to authenticated;

-- Counts requests, so one visitor cannot flood the shop or use up the writing helper. Kept for two days.
-- bucket holds a scrambled address, never the address itself (see lib/limit.ts).
create table public.usage (bucket text not null, at timestamptz not null default now());
create index usage_bucket_at on public.usage (bucket, at);
create index usage_at on public.usage (at);
alter table public.usage enable row level security;
revoke all on public.usage from anon, authenticated;

-- True, and counted, when fewer than "most" were counted in the last "seconds". One at a time per bucket, so a burst cannot slip through.
create function public.use_once(bucket text, most integer, seconds integer) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(use_once.bucket, 0));
  delete from public.usage u where u.at < now() - interval '2 days';
  if (select count(*) from public.usage u where u.bucket = use_once.bucket and u.at > now() - make_interval(secs => use_once.seconds)) >= use_once.most then
    return false;
  end if;
  insert into public.usage (bucket) values (use_once.bucket);
  return true;
end $$;
revoke execute on function public.use_once from public, anon, authenticated;
grant execute on function public.use_once to service_role;

grant execute on function public.place_order to service_role;
