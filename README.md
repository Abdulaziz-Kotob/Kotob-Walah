# كتب وله — Kotob Walah

Website for the Kotob Walah publishing house: its books, the publisher's note on each one, reader reviews, and where to find each book in Kuwait's bookshops. Arabic, right to left. Live at https://kotob-walah.com

Built with Next.js. Reader accounts (email and password) use Supabase Auth.

```
app/            Pages and global styles
components/     Page parts, sign-in forms, drawings
lib/books.ts    Reads the books from the Supabase database
lib/data.ts     Articles, bookshops and the home page text
lib/reader.ts   Reviews and ratings (Supabase); reader details kept in the browser
lib/logo3d.js   The turning 3D logo
public/assets/  Logos, backgrounds, book covers
```

## Running it

```sh
npm install
npm run dev
```

Then open http://localhost:3000.

## Publishing

Every push to `main` updates the live site automatically through Vercel.

## Managing books

Admins add, edit, reorder, hide and delete books, manage user accounts and appoint other admins at `/admin`. Admins are the accounts listed in the `admins` table;
row level security in the database refuses book changes from anyone else.

An admin also needs a code from an authenticator app on their phone, connected at `/admin` on the first visit. If the phone is lost, delete that factor in Supabase (Authentication, Users) and connect a new one. An admin who forgot their password opens the emailed link, enters the code at `/admin`, and then goes to `/reset`.

## The writing helper

At `/write` readers write their own stories, kept in their browser. The helper (`lib/writer.ts`) only suggests: ideas, corrections, other ways to say a sentence. It uses OpenRouter and needs the secret `OPENROUTER_API_KEY`. It asks free models unless `OPENROUTER_TEXT_MODELS` names others (up to three, separated by commas). Questions are counted in the database (`lib/limit.ts`): 30 an hour and 60 a day per visitor, 300 a day for the whole site.

`node scripts/keys.mjs check` tests the secret keys in `.env.local` without showing them, and `send` saves them in Vercel.

## The shop

Readers buy from the book pages, fill in the basket (`/basket`) and pay on MyFatoorah's page (`lib/pay.ts`). Our server then asks MyFatoorah itself before an order counts as paid. Orders appear in `/admin`. `NEXT_PUBLIC_SHOP` decides how it runs:

| Value | What happens |
|---|---|
| `test` | Open, with a notice that it is a test. Only MyFatoorah's test system works: no money moves. **This is how the site runs now.** |
| `on` | Open for real payments. Only the live system works |
| anything else | Hidden |

The settings live in Vercel (production):

| Name | Value |
|---|---|
| `MYFATOORAH_URL` | `https://apitest.myfatoorah.com` for `test`, `https://api.myfatoorah.com` for `on` |
| `MYFATOORAH_TOKEN` | the matching API key. Secret |
| `SUPABASE_SECRET_KEY` | the secret key from Supabase. Secret. The writing helper needs it too |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | optional: Cloudflare Turnstile, which asks "are you human" before an order. Set both or neither. The second is secret |

Orders go through `/api/order`, at most 20 an hour per visitor.

Publish again after changing any of them. Test card for KNET: `8888880000000001`, expiry `09/30`, any 4 digits as the PIN.

## Who can do what

| | Visitors | Users | Admins |
|---|---|---|---|
| Read books, articles and reviews | yes | yes | yes |
| Rate a book (once each), comment on articles | no | yes | yes |
| Delete a review or comment | no | their own | any |
| Manage books and users | no | no | yes |

These rules are enforced by row level security in the database.
