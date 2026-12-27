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

## The writing helper

At `/write` readers write their own stories, kept in their browser. The helper (`lib/writer.ts`) only suggests: ideas, corrections, other ways to say a sentence. It uses OpenRouter and needs the secret `OPENROUTER_API_KEY`. It asks free models unless `OPENROUTER_TEXT_MODELS` names others (up to three, separated by commas).

`node scripts/keys.mjs check` tests the secret keys in `.env.local` without showing them, and `send` saves them in Vercel.

## The shop (hidden for now)

Buy buttons, the basket (`/basket`) and the orders list in `/admin` stay hidden unless `NEXT_PUBLIC_SHOP=on`. Readers pay on MyFatoorah's page (`lib/pay.ts`); our server then asks MyFatoorah itself before an order counts as paid.

To open it, apply `supabase/migrations/20261227120000_shop.sql` to the database, then set these in Vercel (production only) and publish again:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SHOP` | `on` |
| `MYFATOORAH_URL` | `https://api.myfatoorah.com` (test: `https://apitest.myfatoorah.com`) |
| `MYFATOORAH_TOKEN` | the API key from the MyFatoorah account. Secret |
| `SUPABASE_SECRET_KEY` | the secret key from Supabase. Secret |
| `SITE_URL` | `https://kotob-walah.com` (only needed for test copies) |

Never use the test address or test key on the live site: test payments would count as real ones.

## Who can do what

| | Visitors | Users | Admins |
|---|---|---|---|
| Read books, articles and reviews | yes | yes | yes |
| Rate a book (once each), comment on articles | no | yes | yes |
| Delete a review or comment | no | their own | any |
| Manage books and users | no | no | yes |

These rules are enforced by row level security in the database.
