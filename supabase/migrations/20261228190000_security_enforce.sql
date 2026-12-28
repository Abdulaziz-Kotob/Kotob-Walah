-- Step 2 of 2, applied AFTER the new site is live: the old one ordered directly and read user_id.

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

-- 2. An admin is an account in the admins table. (Step 1 also asked for a code from their phone; that was dropped before anyone used it.)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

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
