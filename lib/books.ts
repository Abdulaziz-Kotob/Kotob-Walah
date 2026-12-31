import type { Article, Book, Shop } from './data';
import { SUPABASE_KEY, SUPABASE_URL } from './supabase';

/** Published books, in shelf order. Remembered until the admin page says something changed. */
export async function getBooks(): Promise<Book[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/books?select=*&order=position,id`, {
    headers: { apikey: SUPABASE_KEY }, next: { tags: ['books'], revalidate: 3600 },
  });
  // Throwing keeps the last good version of the page online.
  if (!res.ok) throw new Error(`Could not load the books (${res.status})`);
  return res.json();
}

/** Every bookshop, with the books it has. Kept fresh the same way as the books. */
export async function getShops(): Promise<Shop[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/shops?select=id,name,area,gov,hours,stock:shop_books(book_id,level)&order=name`, {
    headers: { apikey: SUPABASE_KEY }, next: { tags: ['books'], revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Could not load the bookshops (${res.status})`);
  return res.json();
}

/** Everything readers can comment on besides our books, newest first: articles and "stories I read". Kept fresh the same way as the books. */
export async function getPosts(): Promise<Article[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/articles?select=*&order=created_at.desc,id`, {
    headers: { apikey: SUPABASE_KEY }, next: { tags: ['books'], revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Could not load the articles (${res.status})`);
  return res.json();
}
/** The articles, the previous (archived) ones too. */
export const getArticles = async () => (await getPosts()).filter((a) => a.kind === 'article');
export const getStories = async () => (await getPosts()).filter((a) => a.kind === 'story');
