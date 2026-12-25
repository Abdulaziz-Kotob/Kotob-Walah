# كتب وله — Kotob Walah

Website for the Kotob Walah publishing house: its books, the publisher's note on each one, reader reviews, and where to find each book in Kuwait's bookshops. Arabic, right to left. Live at https://kotob-walah.vercel.app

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

## Who can do what

| | Visitors | Users | Admins |
|---|---|---|---|
| Read books, articles and reviews | yes | yes | yes |
| Rate a book (once each), comment on articles | no | yes | yes |
| Delete a review or comment | no | their own | any |
| Manage books and users | no | no | yes |

These rules are enforced by row level security in the database.
