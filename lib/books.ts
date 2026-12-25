import type { Book } from './data';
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
