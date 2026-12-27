-- The shop: book prices and orders. Applied to the live database on 27 December 2026.

-- Prices are in fils (1 KD = 1000). 0 = free, empty = not for sale.
alter table public.books add column price integer check (price between 0 and 1000000);
update public.books b set price = v.price
  from (values ('b1', 3000), ('b2', 5000), ('b3', 0), ('b4', 3000), ('b8', 0)) as v (id, price) where b.id = v.id;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity (start with 1001) unique,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (phone ~ '^[24569][0-9]{7}$'),
  gov text not null check (char_length(gov) between 1 and 40),
  area text not null check (char_length(area) between 2 and 60),
  address text not null check (char_length(address) between 3 and 300),
  notes text not null default '' check (char_length(notes) <= 300),
  items jsonb not null, -- [{id, title, price, qty}] as they were when ordered
  delivery integer not null check (delivery >= 0),
  total integer not null check (total >= 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'paid', 'sent', 'cancelled')),
  -- filled in by our server when the reader goes to pay, never by the reader
  invoice_id text unique,
  payment_url text,
  payment_expires timestamptz,
  payment_id text,
  paid_at timestamptz
);
create index orders_created_at on public.orders (created_at desc);
create index orders_phone on public.orders (phone, created_at);

-- Names, phones and addresses: only admins may look, and they may only change the status.
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select, update (status) on public.orders to authenticated;
grant select, update on public.orders to service_role;
create policy "admins read orders" on public.orders for select to authenticated
  using (exists (select 1 from public.admins where admins.user_id = (select auth.uid())));
create policy "admins change orders" on public.orders for update to authenticated
  using (exists (select 1 from public.admins where admins.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where admins.user_id = (select auth.uid())));

-- Anyone may order, but only through here: the prices come from the books table, never from the visitor's browser.
-- basket: {"b1": 2, "b3": 1}. expected: the total the reader saw, so nobody pays a price that changed meanwhile.
create function public.place_order(basket jsonb, expected integer, name text, phone text, gov text, area text, address text, notes text default '')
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
  if (select count(*) from public.orders o where o.phone = place_order.phone and o.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too many orders' using errcode = 'P0429';
  end if;
  return query
    insert into public.orders as o (name, phone, gov, area, address, notes, items, delivery, total)
    values (btrim(place_order.name), place_order.phone, place_order.gov, btrim(place_order.area), btrim(place_order.address), btrim(coalesce(place_order.notes, '')), lines, delivery, sum_total)
    returning o.id, o.number, o.total;
end $$;
revoke execute on function public.place_order from public;
grant execute on function public.place_order to anon, authenticated;
