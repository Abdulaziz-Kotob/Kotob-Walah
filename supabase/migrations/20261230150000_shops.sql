-- Bookshops, and which books each one has. They used to be fixed examples inside the site's code; now the admin page manages them.
-- Applied BEFORE the new site is published: the old site does not look at these tables.

create table public.shops (
  id text primary key default gen_random_uuid()::text,
  name text not null check (char_length(name) between 2 and 100),
  area text not null check (char_length(area) between 2 and 60),
  gov text not null check (gov in ('العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير')),
  hours text not null default '' check (char_length(hours) <= 60),
  unique (name, area)
);
-- 2 = available, 1 = few copies. Not available = no row.
create table public.shop_books (
  shop_id text not null references public.shops (id) on delete cascade,
  book_id text not null references public.books (id) on delete cascade,
  level smallint not null check (level in (1, 2)),
  primary key (shop_id, book_id)
);
create index shop_books_book on public.shop_books (book_id);

-- Everyone may read; only admins may change.
alter table public.shops enable row level security;
alter table public.shop_books enable row level security;
revoke all on public.shops, public.shop_books from anon, authenticated;
grant select on public.shops, public.shop_books to anon, authenticated;
grant insert, delete on public.shops to authenticated;
grant insert, update, delete on public.shop_books to authenticated;
create policy "everyone reads shops" on public.shops for select to anon, authenticated using (true);
create policy "admins add shops" on public.shops for insert to authenticated with check ((select public.is_admin()));
create policy "admins delete shops" on public.shops for delete to authenticated using ((select public.is_admin()));
-- the books table has its own rules, so a hidden book stays hidden here too
create policy "everyone reads stock of visible books" on public.shop_books for select to anon, authenticated using (exists (select 1 from public.books b where b.id = book_id));
create policy "admins add stock" on public.shop_books for insert to authenticated with check ((select public.is_admin()));
create policy "admins change stock" on public.shop_books for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete stock" on public.shop_books for delete to authenticated using ((select public.is_admin()));

-- The 15 example shops, with the same books they showed before.
insert into public.shops (id, name, area, gov, hours) values
  ('s1', 'مكتبة الورّاق', 'السالمية', 'حولي', '٩ ص – ١٠ م'),
  ('s2', 'دار الحكايا', 'الشويخ', 'العاصمة', '١٠ ص – ١٠ م'),
  ('s3', 'رفّ المدينة', 'القبلة', 'العاصمة', '٩ ص – ٩ م'),
  ('s4', 'مكتبة النوير', 'الفحيحيل', 'الأحمدي', '٤ م – ١١ م'),
  ('s5', 'بيت القرّاء', 'الجابرية', 'حولي', '١٠ ص – ١١ م'),
  ('s6', 'مكتبة الزرزور', 'خيطان', 'الفروانية', '٩ ص – ١٠ م'),
  ('s7', 'كتب الصباح', 'صباح السالم', 'مبارك الكبير', '١٠ ص – ١٠ م'),
  ('s8', 'مكتبة القلم الأزرق', 'العارضية', 'الفروانية', '٤ م – ١٠ م'),
  ('s9', 'ركن الكينا', 'المنقف', 'الأحمدي', '١٠ ص – ٩ م'),
  ('s10', 'أوراق الخليج', 'الشرق', 'العاصمة', '٩ ص – ٩ م'),
  ('s11', 'سنابل للكتب', 'الرميثية', 'حولي', '١٠ ص – ١٠ م'),
  ('s12', 'حكايا الصغار', 'الفروانية', 'الفروانية', '٤ م – ١٠ م'),
  ('s13', 'تاء الحكاية', 'العدان', 'مبارك الكبير', '١٠ ص – ١٠ م'),
  ('s14', 'فنار الكتب', 'أبو حليفة', 'الأحمدي', '٩ ص – ١١ م'),
  ('s15', 'نون والقلم', 'كيفان', 'العاصمة', '١٠ ص – ٩ م');
insert into public.shop_books (shop_id, book_id, level)
select shop_id, book_id, case when v = 2 then 1 else 2 end from (
  select s.id as shop_id, b.id as book_id, (n.s * 7 + n.b * 3 + n.s * n.b) % 5 as v
  from public.shops s cross join public.books b
  cross join lateral (select substr(s.id, 2)::integer as s, case when b.id ~ '^b[0-9]{1,4}$' then substr(b.id, 2)::integer end as b) n
) x where v >= 2;
