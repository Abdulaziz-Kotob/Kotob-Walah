'use client';
// Reviews and reader details kept in this browser (localStorage).
import { useSyncExternalStore } from 'react';
import KW, { type Review } from './data';

export type Profile = { gender: string; age: string; nat: string; gov: string; area: string };

const EVENT = 'kw-store';
function subscribe(fn: () => void) {
  addEventListener(EVENT, fn); addEventListener('storage', fn);
  return () => { removeEventListener(EVENT, fn); removeEventListener('storage', fn); };
}
function raw(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
function parse<T>(s: string | null): T | null { try { return s ? JSON.parse(s) : null; } catch { return null; } }
function save(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage blocked */ } dispatchEvent(new Event(EVENT)); }
function useStored<T>(key: string) { return parse<T>(useSyncExternalStore(subscribe, () => raw(key), () => null)); }

export const useProfile = () => useStored<Profile>('kw.reader');
export const saveProfile = (p: Profile) => save('kw.reader', p);

export function useReviews(id: string): Review[] {
  const mine = useStored<Record<string, Review[]>>('kw.reviews')?.[id] ?? [];
  return [...mine, ...(KW.seedReviews[id] ?? [])];
}
export function addReview(id: string, r: Review) {
  const all = parse<Record<string, Review[]>>(raw('kw.reviews')) ?? {};
  save('kw.reviews', { ...all, [id]: [r, ...(all[id] ?? [])] });
}
