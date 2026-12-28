-- Step 2 of 2, applied AFTER the new site is live and both admins have connected their phones at /admin.
-- (An admin who has not can still connect one afterwards; until then the admin page shows nothing.)

-- 1. Orders come only through our server, which counts them per visitor (app/api/order/route.ts).
revoke execute on function public.place_order from public, anon, authenticated;
-- The same function without its limit per phone number: that let a stranger block somebody else's number.
create or replace function public.place_order(basket jsonb, expected integer, name text, phone text, gov text, area text, address text, notes text default '')
returns table (id uuid, number integer, total integer)
language plpgsql security definer set search_path to '' as $$
#variable_conflict use_column
declare
  delivery constant integer := 1000;
  lines jsonb;
  found_books integer;
  sum_total integer;
begin
  if jsonb_typeof(basket) is distinct from 'object' or (select count(*) from jsonb_object_keys(basket)) not between 1 and 50 then
    raise exception 'empty basket' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_each_text(basket) e where e.value is null or e.value !~ '^([1-9]|10)$') then
    raise exception 'bad quantity' using errcode = '22023';
  end if;
  -- one copy of each free book per order
  select count(*), jsonb_agg(jsonb_build_object('id', b.id, 'title', b.title, 'price', b.price, 'qty', e.value::integer) order by b.position, b.id), sum(b.price * e.value::integer) + delivery
    into found_books, lines, sum_total
    from jsonb_each_text(basket) e join public.books b on b.id = e.key
    where b.published and b.price is not null and (b.price > 0 or e.value = '1');
  if found_books <> (select count(*) from jsonb_object_keys(basket)) then
    raise exception 'a book is not for sale' using errcode = 'P0409';
  end if;
  if sum_total is distinct from expected then
    raise exception 'the total changed' using errcode = 'P0409';
  end if;
  return query
    insert into public.orders as o (name, phone, gov, area, address, notes, items, delivery, total)
    values (btrim(place_order.name), place_order.phone, place_order.gov, btrim(place_order.area), btrim(place_order.address), btrim(coalesce(place_order.notes, '')), lines, delivery, sum_total)
    returning o.id, o.number, o.total;
end $$;

-- 2. Admin work needs the code from the admin's phone, not only the password.
alter policy "admins read orders" on public.orders using ((select public.is_admin()));
alter policy "admins change orders" on public.orders using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "admins add books" on public.books with check ((select public.is_admin()));
alter policy "admins edit books" on public.books using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "admins delete books" on public.books using ((select public.is_admin()));
alter policy "readers read published books, admins read all" on public.books using (published or (select public.is_admin()));
alter policy "users delete their own, admins any" on public.reviews using (user_id = (select auth.uid()) or (select public.is_admin()));
alter policy "admins upload covers" on storage.objects with check (bucket_id = 'covers' and (select public.is_admin()));
alter policy "admins delete covers" on storage.objects using (bucket_id = 'covers' and (select public.is_admin()));
alter policy "admins see cover files" on storage.objects using (bucket_id = 'covers' and (select public.is_admin()));

create or replace function public.list_users()
returns table (id uuid, email text, created_at timestamptz, confirmed boolean, last_sign_in_at timestamptz, admin boolean)
language plpgsql stable security definer set search_path to '' as $$
begin
  -- runs with the owner's rights, so check the caller first
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return query
    select u.id, u.email::text, u.created_at, u.email_confirmed_at is not null, u.last_sign_in_at,
           exists (select 1 from public.admins a where a.user_id = u.id)
    from auth.users u order by u.created_at desc;
end $$;

create or replace function public.remove_user(target uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  lock table public.admins in share row exclusive mode;
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  -- covers the caller too, who is always an admin
  if exists (select 1 from public.admins a where a.user_id = target) then
    raise exception 'remove the admin rights first' using errcode = '22023';
  end if;
  delete from auth.users u where u.id = target;
end $$;

create or replace function public.set_admin(target uuid, make_admin boolean) returns void
language plpgsql security definer set search_path to '' as $$
begin
  -- one change at a time, so two admins cannot demote each other at once
  lock table public.admins in share row exclusive mode;
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if target = (select auth.uid()) then
    raise exception 'you cannot change your own rights' using errcode = '22023';
  end if;
  if make_admin then
    if not exists (select 1 from auth.users u where u.id = target and u.email_confirmed_at is not null) then
      raise exception 'no confirmed user with this id' using errcode = '22023';
    end if;
    insert into public.admins (user_id) values (target) on conflict do nothing;
  else
    delete from public.admins a where a.user_id = target;
  end if;
end $$;

-- 3. Reviews no longer carry the writer's account number. The two functions below still need it, so they run with the owner's rights.
create or replace function public.limit_reviews() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if (select count(*) from public.reviews r where r.user_id = new.user_id and r.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many reviews' using errcode = 'P0429';
  end if;
  return new;
end $$;

create or replace function public.readers_summary()
returns table (kind text, value text, readers bigint)
language sql stable security definer set search_path to '' as $$
  with latest as (
    select distinct on (r.user_id) r.gender, r.age, r.gov from public.reviews r where (select public.is_admin()) order by r.user_id, r.created_at desc, r.id
  )
  select v.kind, v.value, count(*) from latest l
    cross join lateral (values ('gender', l.gender), ('age', l.age), ('gov', l.gov), ('all', '')) as v (kind, value)
  group by v.kind, v.value;
$$;

revoke select on public.reviews from anon, authenticated;
grant select (id, book_id, article_id, stars, body, name, gender, age, gov, created_at) on public.reviews to anon, authenticated;
