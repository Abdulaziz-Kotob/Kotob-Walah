-- Articles, written on the admin page. They used to be fixed examples inside the site's code.
-- Applied BEFORE the new site is published: the old site does not look at this table.

create sequence public.articles_number start with 4;
create table public.articles (
  -- a1, a2, …: the same form the comments (reviews.article_id) and the links already use
  id text primary key default 'a' || nextval('public.articles_number') check (id ~ '^a[0-9]{1,6}$'),
  title text not null check (char_length(btrim(title)) >= 2 and char_length(title) <= 200),
  body text not null check (char_length(btrim(body)) >= 20 and char_length(body) <= 20000), -- one paragraph per line
  created_at timestamptz not null default now(),
  archived boolean not null default false -- true = shown under "previous articles", with its comments
);

-- Everyone may read; only admins may write. Readers can only comment (the reviews table has its own rules).
alter table public.articles enable row level security;
revoke all on public.articles from anon, authenticated;
revoke all on sequence public.articles_number from anon, authenticated;
grant select on public.articles to anon, authenticated;
grant insert (title, body), update (title, body, archived), delete on public.articles to authenticated;
grant usage on sequence public.articles_number to authenticated;
create policy "everyone reads articles" on public.articles for select to anon, authenticated using (true);
create policy "admins write articles" on public.articles for insert to authenticated with check ((select public.is_admin()));
create policy "admins edit articles" on public.articles for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete articles" on public.articles for delete to authenticated using ((select public.is_admin()));

-- The three example articles, as they were.
insert into public.articles (id, title, body, created_at) values
  ('a1', 'لماذا نتبع الحكايات؟', 'كل قارئ يتذكر أول كتاب أخذه بعيداً. قد لا يتذكر العنوان، ولا الرسومات، لكنه يتذكر الشعور: أنه تبع شيئاً ولم يعد تماماً.
في «كتب وله» نبحث عن هذا الشعور في كل مخطوطة تصلنا. نسأل أنفسنا: هل سيتبع القارئ هذه الحكاية حتى آخرها؟
هذه المقالة الأولى في سلسلة نكتب فيها عن الكتب التي نختارها، ولماذا.', '2026-11-20 09:00+03'),
  ('a2', 'كيف نصنع أغلفة كتبنا', 'أغلفة كتبنا مطويّة كالأوريغامي: أشكال بسيطة، وألوان من أشجار الكينا وسماء الصباح وزهر النوير.
نبدأ كل غلاف بسؤال واحد: ما الشكل الذي لم يُرسم بعد في هذه الحكاية؟', '2026-11-02 09:00+03'),
  ('a3', 'القراءة مع الأطفال قبل النوم', 'عشر دقائق كل مساء تكفي. اختر كتاباً قصيراً، واقرأه بصوتك العادي، ودَع الطفل يقلب الصفحات.
لا تسأله ماذا فهم؛ اسأله ماذا يتوقّع أن يحدث بعد ذلك.', '2026-10-15 09:00+03');

-- A comment belongs to a real article, moves with it, and is deleted only with it.
alter table public.reviews add constraint reviews_article_id_fkey foreign key (article_id) references public.articles (id) on delete cascade;
