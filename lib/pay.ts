// Taking payment through MyFatoorah. Server only: it uses two secret keys that must never reach a browser.
import { createClient } from '@supabase/supabase-js';
import type { Order } from './shop';
import { SUPABASE_URL } from './supabase';

// Test: https://apitest.myfatoorah.com, live in Kuwait: https://api.myfatoorah.com. No default, so test payments can never pass as real ones by accident.
const API = process.env.MYFATOORAH_URL;
export const SITE = process.env.SITE_URL || 'https://kotob-walah.com';
// Test payments only while the shop says it is a test, real ones only when it is really open.
const RIGHT_SYSTEM = !!API && API === { test: 'https://apitest.myfatoorah.com', on: 'https://api.myfatoorah.com' }[process.env.NEXT_PUBLIC_SHOP ?? ''];
export const SHOP_READY = RIGHT_SYSTEM && !!process.env.MYFATOORAH_TOKEN && !!process.env.SUPABASE_SECRET_KEY;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

type Row = Order & { invoice_id: string | null; payment_url: string | null; payment_expires: string | null };
type Payment = {
  Invoice: { Id: string; Status: string; ExternalIdentifier: string | null };
  Transaction: { Status: string; PaymentId: string };
  Amount: { BaseCurrency: string; ValueInBaseCurrency: string };
};

const orders = () => createClient(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } }).from('orders');

export async function getOrder(id: string): Promise<Row | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await orders().select('*').eq('id', id).maybeSingle<Row>();
  if (error) throw new Error(`Could not read the order: ${error.message}`);
  return data;
}

async function ask<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(API + path, {
    method, cache: 'no-store', signal: AbortSignal.timeout(20_000),
    headers: { authorization: `Bearer ${process.env.MYFATOORAH_TOKEN}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  });
  const reply = await res.json().catch(() => null);
  if (!res.ok || !reply?.IsSuccess) throw new Error(`MyFatoorah ${res.status}: ${reply?.Message ?? ''} ${JSON.stringify(reply?.ValidationErrors ?? '')}`);
  return reply.Data;
}

/** The address where this order can be paid. One order keeps one open invoice, so it cannot be paid twice by trying again. */
export async function paymentUrl(id: string): Promise<string | null> {
  const order = await getOrder(id);
  if (!order || order.status === 'cancelled') return null;
  if (order.status !== 'unpaid') return `${SITE}/order/${id}`;
  const open = (o: Row | null) => o?.payment_url && Date.parse(o.payment_expires ?? '') > Date.now() + 60_000 ? o.payment_url : null;
  if (open(order)) return open(order);

  const expires = new Date(Date.now() + 24 * 3600_000).toISOString();
  const made = await ask<{ InvoiceId: string; PaymentURL: string }>('POST', '/v3/payments', {
    Order: { Amount: order.total / 1000, Currency: 'KWD', ExternalIdentifier: order.id },
    Customer: { Name: order.name, Mobile: { CountryCode: '+965', Number: order.phone }, Reference: String(order.number) },
    Language: 'AR', PaymentExpiry: expires,
    IntegrationUrls: {
      // MyFatoorah refuses "localhost" but takes the same computer by its number.
      Redirection: `${SITE.replace('//localhost', '//127.0.0.1')}/api/pay/return`,
      ...(SITE.startsWith('https:') && { Webhook: `${SITE}/api/pay/webhook` }),
    },
  });
  // If two presses raced, keep the first invoice and forget this one.
  let save = orders().update({ invoice_id: made.InvoiceId, payment_url: made.PaymentURL, payment_expires: expires }).eq('id', id).eq('status', 'unpaid');
  save = order.invoice_id ? save.eq('invoice_id', order.invoice_id) : save.is('invoice_id', null);
  const { data, error } = await save.select('id');
  if (error) throw new Error(`Could not save the invoice: ${error.message}`);
  return data.length ? made.PaymentURL : open(await getOrder(id));
}

/** Asks MyFatoorah itself what happened, and marks the order paid only if everything matches. Returns the order's id. */
export async function confirmPayment(paymentId: string | null | undefined): Promise<string | null> {
  if (!paymentId || !/^\d{5,40}$/.test(paymentId)) return null;
  const p = await ask<Payment>('GET', `/v3/payments/${paymentId}`);
  const order = await getOrder(p.Invoice.ExternalIdentifier ?? '');
  if (!order || order.invoice_id !== String(p.Invoice.Id)) return null;
  if (p.Invoice.Status !== 'PAID' || p.Transaction.Status !== 'SUCCESS') return order.id;
  if (!['KWD', 'KD'].includes(p.Amount.BaseCurrency) || Math.round(Number(p.Amount.ValueInBaseCurrency) * 1000) !== order.total) {
    console.error(`Order ${order.number}: paid ${p.Amount.ValueInBaseCurrency} ${p.Amount.BaseCurrency}, expected ${order.total} fils`);
    return order.id;
  }
  // Money that arrives for a cancelled order still counts: the admin must see it.
  const { error } = await orders().update({ status: 'paid', payment_id: paymentId, paid_at: new Date().toISOString() }).eq('id', order.id).in('status', ['unpaid', 'cancelled']);
  if (error) throw new Error(`Could not mark order ${order.number} as paid: ${error.message}`);
  return order.id;
}
