'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from './supabase';

// ---------- the reader's own details, kept in this browser ----------
export type Profile = { gender: string; age: string; nat: string; gov: string; area: string };

const EVENT = 'kw-store';
function subscribe(fn: () => void) {
  addEventListener(EVENT, fn); addEventListener('storage', fn);
  return () => { removeEventListener(EVENT, fn); removeEventListener('storage', fn); };
}
function raw() { try { return localStorage.getItem('kw.reader'); } catch { return null; } }
export function useProfile(): Profile | null {
  const s = useSyncExternalStore(subscribe, raw, () => null);
  try { return s ? JSON.parse(s) : null; } catch { return null; }
}
export function saveProfile(p: Profile) {
  try { localStorage.setItem('kw.reader', JSON.stringify(p)); } catch { /* storage blocked */ }
  dispatchEvent(new Event(EVENT));
}

// ---------- reviews and comments, shared by everyone through the database ----------
export type Review = { id: string; mine: boolean; stars: number | null; body: string; name: string; gender: string; age: string; gov: string; created_at: string };
/** A book gets rated reviews; an article gets comments. */
export type Item = { book_id: string } | { article_id: string };
type State = { list?: Review[]; failed?: boolean };

const EMPTY: State = {};
const cache = new Map<string, State>(), listeners = new Set<() => void>();
const entry = (item: Item) => Object.entries(item)[0] as [string, string];
const watch = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

export async function loadReviews(item: Item) {
  const [column, id] = entry(item), key = column + id;
  // The database does not say who wrote what, only which ones are yours.
  const { data: { session } } = await supabase().auth.getSession();
  const [{ data, error }, own] = await Promise.all([
    supabase().from('reviews').select('id,stars,body,name,gender,age,gov,created_at').eq(column, id).order('created_at', { ascending: false }),
    session ? supabase().rpc('my_reviews') : null,
  ]);
  const ids = new Set<string>(own?.data ?? []);
  cache.set(key, error ? { list: cache.get(key)?.list, failed: true } : { list: data.map((r) => ({ ...r, mine: ids.has(r.id) })) });
  listeners.forEach((fn) => fn());
}
export function useReviews(item: Item): State {
  const [column, id] = entry(item), key = column + id;
  useEffect(() => { void loadReviews({ [column]: id } as Item); }, [column, id]);
  return useSyncExternalStore(watch, () => cache.get(key) ?? EMPTY, () => EMPTY);
}
