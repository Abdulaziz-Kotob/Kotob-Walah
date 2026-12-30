-- A book can be marked "sold out" on the admin page. Applied BEFORE the new site is published: the old site ignores the column.
alter table public.books add column sold_out boolean not null default false;

-- The same function as before, except that it refuses a sold out book ("not b.sold_out").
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
    where b.published and b.price is not null and not b.sold_out and (b.price > 0 or e.value = '1');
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
