'use client';
// The shop: prices, the basket kept in this browser, and sending an order to our server (app/api/order).
import { useSyncExternalStore } from 'react';
import { ar } from './data';

/** "test": open, but on MyFatoorah's test system: no money moves and no book is sent. "on": real payments. Anything else: hidden. */
export const SHOP_TEST = process.env.NEXT_PUBLIC_SHOP === 'test';
export const SHOP_OPEN = SHOP_TEST || process.env.NEXT_PUBLIC_SHOP === 'on';

/** Fils, like every price here (1 KD = 1000 fils). Charged once per order; place_order in the database adds the same. */
export const DELIVERY = 1000;
export const MAX_COPIES = 10;

export function money(fils: number) {
  return `${ar(fils % 1000 ? (fils / 1000).toFixed(3) : fils / 1000).replace('.', '٫')} د.ك`;
}
export const priceLabel = (fils: number) => fils ? money(fils) : 'مجاناً';

// ---------- the basket: book id → copies ----------
export type Basket = Record<string, number>;
const KEY = 'kw.basket', NOTHING: Basket = {};
const listeners = new Set<() => void>();
let text: string | null | undefined, basket = NOTHING;

function read(): Basket {
  let now = text ?? null;
  try { now = localStorage.getItem(KEY); } catch { /* storage blocked: the basket lasts until the page is closed */ }
  if (now !== text) {
    text = now;
    try {
      const saved: unknown = JSON.parse(now ?? '{}');
      basket = Object.fromEntries(Object.entries(saved ?? {}).filter(([, n]) => Number.isInteger(n) && n >= 1 && n <= MAX_COPIES));
    } catch { basket = NOTHING; }
  }
  return basket;
}
function subscribe(fn: () => void) {
  listeners.add(fn); addEventListener('storage', fn);
  return () => { listeners.delete(fn); removeEventListener('storage', fn); };
}
export const useBasket = () => useSyncExternalStore(subscribe, read, () => NOTHING);

export function setCopies(id: string, copies: number) {
  const next = { ...read() };
  if (copies > 0) next[id] = Math.min(copies, MAX_COPIES); else delete next[id];
  save(next);
}
export const emptyBasket = () => save({});
function save(next: Basket) {
  basket = next; text = JSON.stringify(next);
  try { localStorage.setItem(KEY, text); } catch { /* storage blocked */ }
  listeners.forEach((fn) => fn());
}

// ---------- the order ----------
/** Orders from the test system keep its address, so they stay recognisable after the shop opens for real. */
export const isTest = (o: Pick<Order, 'payment_url'>) => /^https:\/\/demo\./i.test(o.payment_url ?? '');

/** Remembers which order the reader went to pay, so the basket is emptied once, and only for that order. */
const PAYING = 'kw.paying';
export function paid(id: string) {
  try { if (localStorage.getItem(PAYING) !== id) return; localStorage.removeItem(PAYING); } catch { return; }
  emptyBasket();
}
/** Opens MyFatoorah's payment page for this order. False when it could not be opened. */
export async function goPay(id: string) {
  const res = await fetch('/api/pay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order: id }) }).catch(() => null);
  const url = res?.ok ? (await res.json().catch(() => null))?.url : null;
  if (!url) return false;
  try { localStorage.setItem(PAYING, id); } catch { /* storage blocked */ }
  location.assign(url);
  return true;
}

export type Buyer = { name: string; phone: string; gov: string; area: string; address: string; notes: string };
export type Status = 'unpaid' | 'paid' | 'sent' | 'cancelled';
export type Order = Buyer & { id: string; number: number; created_at: string; items: { id: string; title: string; price: number; qty: number }[]; delivery: number; total: number; status: Status; payment_url?: string | null };

/** "+965 ٥٥٥٥ ٥٥٥٥" → "55555555", or null when it is not a Kuwaiti mobile or landline number. */
export function kuwaitPhone(typed: string) {
  const digits = typed.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').replace(/^(00)?965(?=\d{8}$)/, '');
  return /^[24569]\d{7}$/.test(digits) ? digits : null;
}

/** The database works out the price itself and refuses the order if it differs from the total the reader saw. */
export async function placeOrder(books: Basket, total: number, buyer: Buyer, token: string) {
  const res = await fetch('/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ basket: books, expected: total, buyer, token }) }).catch(() => null);
  const order: Pick<Order, 'id' | 'number' | 'total'> | null = res?.ok ? await res.json().catch(() => null) : null;
  return { order, status: res?.status ?? 0 };
}
