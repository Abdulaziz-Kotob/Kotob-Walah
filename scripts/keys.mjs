// Handles the secret keys in .env.local without ever showing them.
//   node scripts/keys.mjs supabase   signs in to Supabase and saves its secret key in .env.local
//   node scripts/keys.mjs check      asks MyFatoorah and Supabase whether the keys work
//   node scripts/keys.mjs send       checks again, then saves them in Vercel (production only)
//   Add "openrouter" after check or send to handle only the writing helper's key.
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const FILE = join(import.meta.dirname, '..', '.env.local'), REF = 'fpmdscmhvgtjczpfnmuk';
process.env.NODE_USE_SYSTEM_CA = '1'; // accept the certificates Windows accepts (antivirus programs add one)
if (!process.execArgv.includes('--use-system-ca')) process.exit(spawnSync(process.execPath, ['--use-system-ca', ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1);

const WRITER_ONLY = process.argv[3] === 'openrouter';
const read = () => parseEnv(readFileSync(FILE, 'utf8'));
const ask = async (url, init) => { const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }); return { status: r.status, body: await r.json().catch(() => null) }; };
const say = (ok, text) => { console.log(`${ok ? 'OK ' : 'NO '} ${text}`); return ok; };

async function checkWriter(e) {
  if (!e.OPENROUTER_API_KEY) return say(false, 'OPENROUTER_API_KEY is empty in .env.local');
  const { status } = await ask('https://openrouter.ai/api/v1/key', { headers: { authorization: `Bearer ${e.OPENROUTER_API_KEY.trim()}` } });
  return say(status === 200, status === 200 ? 'OpenRouter accepts the key' : `OpenRouter does not accept this key (${status})`);
}

async function check() {
  if (WRITER_ONLY) return checkWriter(read());
  const e = read(), test = e.NEXT_PUBLIC_SHOP === 'test', right = e.MYFATOORAH_URL === (test ? 'https://apitest.myfatoorah.com' : 'https://api.myfatoorah.com');
  let good = say(right, `The shop is in ${test ? 'TEST mode (no real money)' : 'REAL mode'} and the MyFatoorah address ${right ? 'matches' : 'does not match it'}`);
  if (!e.MYFATOORAH_TOKEN) good = say(false, 'MYFATOORAH_TOKEN is empty in .env.local');
  else {
    // Lists the ways to pay. It creates no invoice and moves no money.
    const { status, body } = await ask(`${e.MYFATOORAH_URL}/v2/InitiatePayment`, { method: 'POST', headers: { authorization: `Bearer ${e.MYFATOORAH_TOKEN.trim()}`, 'content-type': 'application/json' }, body: JSON.stringify({ InvoiceAmount: 4, CurrencyIso: 'KWD' }) });
    const ways = body?.Data?.PaymentMethods ?? [];
    good = say(status === 200 && body?.IsSuccess === true, status === 401 ? 'MyFatoorah does not accept this key' : status === 200 ? 'MyFatoorah accepts the key' : `MyFatoorah answered ${status}: ${body?.Message ?? ''}`) && good;
    for (const w of ways) console.log(`     can pay with ${w.PaymentMethodEn}; MyFatoorah's charge on a 4 KD order: ${w.ServiceCharge} KD`);
    if (status === 200) good = say(ways.some((w) => /knet/i.test(w.PaymentMethodEn)), 'KNET is switched on in the account') && good;
  }
  if (!e.SUPABASE_SECRET_KEY) good = say(false, 'SUPABASE_SECRET_KEY is empty in .env.local');
  else {
    const { status } = await ask(`https://${REF}.supabase.co/rest/v1/orders?select=id&limit=1`, { headers: { apikey: e.SUPABASE_SECRET_KEY.trim() } });
    good = say(status === 200, status === 200 ? 'Supabase accepts the key and it can read orders' : `Supabase does not accept this key (${status})`) && good;
  }
  if (e.OPENROUTER_API_KEY) good = await checkWriter(e) && good;
  return good;
}

function getSupabase() {
  const cli = (args, more) => spawnSync(`npx --yes supabase ${args}`, { shell: true, encoding: 'utf8', ...more });
  if (cli('login', { stdio: 'inherit' }).status) { console.log('NO  Supabase sign-in did not finish'); return false; }
  const out = cli(`projects api-keys --remote=${REF} --reveal --output json`, { stdio: ['inherit', 'pipe', 'inherit'] }).stdout ?? '';
  const key = out.match(/sb_secret_[A-Za-z0-9_-]{10,}/)?.[0];
  if (!key) return say(false, 'No secret key came back. Create one in Supabase: Settings, API Keys, Secret keys');
  writeFileSync(FILE, readFileSync(FILE, 'utf8').replace(/^SUPABASE_SECRET_KEY=.*$/m, () => `SUPABASE_SECRET_KEY=${key}`));
  return say(true, 'The Supabase key is saved in .env.local');
}

async function send() {
  if (!await check()) { console.log('\nNothing was sent. Fix the lines marked NO first.'); return false; }
  // The Claude app keeps its own copy of the Vercel sign-in; use it when there is one.
  const packages = join(process.env.LOCALAPPDATA ?? '', 'Packages');
  const login = (existsSync(packages) ? readdirSync(packages) : []).filter((n) => n.startsWith('Claude')).map((n) => join(packages, n, 'LocalCache', 'Roaming', 'com.vercel.cli', 'Data')).find((p) => existsSync(join(p, 'auth.json')));
  const e = read();
  for (const name of (WRITER_ONLY ? ['OPENROUTER_API_KEY'] : ['MYFATOORAH_TOKEN', 'SUPABASE_SECRET_KEY', 'OPENROUTER_API_KEY']).filter((n) => e[n])) {
    try {
      execSync(`vercel env add ${name} --environment production --sensitive --force --yes${login ? ` --global-config "${login}"` : ''}`, { cwd: join(import.meta.dirname, '..'), input: e[name].trim(), stdio: ['pipe', 'ignore', 'pipe'] });
      say(true, `${name} is saved in Vercel`);
    } catch (err) {
      const why = String(err.stderr ?? '').split('\n').find((l) => /error/i.test(l)) ?? '';
      return say(false, `${name} was not saved in Vercel. ${why.replaceAll(e[name].trim(), '***')}`);
    }
  }
  return true;
}

const run = { check, supabase: getSupabase, send }[process.argv[2]];
if (!run) { console.log('Use: node scripts/keys.mjs supabase | check | send'); process.exit(1); }
process.exitCode = await run() ? 0 : 1;
