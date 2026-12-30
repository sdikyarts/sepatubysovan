# sepatubysovan

An Indonesian-language shoe store with a customer storefront and a staff admin area.

**Payments are a dummy.** Checkout never charges anyone: every order placed is saved as "Dibayar". Don't use it for real sales.

## What's in it

- **Storefront:** 85 shoes in Men, Women, Unisex and Kids, with search, filters, product galleries, wishlist and cart. Checkout needs an account, so every order reaches the shop and the customer's order history. Customers can edit their profile and reset their password.
- **Admin (`/admin`):** sales overview, orders, products and photos, promo codes, customers, staff and roles. "Duplikat produk" starts a new product from an existing one. Access is controlled by role permissions, checked on the server.

Live demo: https://sepatubysovan.vercel.app

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4 with CSS Modules, and Neon for Postgres, sign-in and file storage.

## How it fits together

```mermaid
flowchart LR
  B[Browser] -->|pages, actions| N[Next.js on Vercel]
  N -->|SQL| P[(Neon Postgres)]
  N -->|sessions| A[Neon Auth]
  N -->|signed upload form| B
  B -->|photo upload| S[(Neon Object Storage)]
  S -->|product photos| N
```

The catalogue is cached and refreshed when staff save a product. Checkout reads live prices and stock, and the server works out the total itself.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` with the values for the Neon **dev** branch. Env files are ignored by git; never commit them.

   | Variable | Used for |
   |---|---|
   | `DATABASE_URL` | App queries (pooled connection) |
   | `DATABASE_URL_UNPOOLED` | Migrations and the scripts in `scripts/` (direct connection) |
   | `NEON_BRANCH` | Branch name, printed by the scripts so you can see where they ran |
   | `NEON_AUTH_BASE_URL` | Neon Auth |
   | `NEON_AUTH_COOKIE_SECRET` | Signing session cookies |
   | `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Neon Object Storage |

3. Apply the database migrations:

   ```bash
   npm run db:migrate
   ```

4. Start the app and open http://localhost:3000:

   ```bash
   npm run dev
   ```

### Create the first Owner

Register an account at `/register`, then give it the Owner role:

```bash
npm run staff:grant -- you@example.com owner
```

After that, Owners manage staff at `/admin/staf`. To remove someone's staff access from the command line, pass `--remove` instead of a role.

### Load the catalogue

`db/catalog/instagram.json` lists the shop's shoes with prices, sizes, details and the source post. The photos are not in git: keep them in a folder as `<product id>-1.webp`, `<product id>-2.webp` and so on.

```bash
node --env-file=.env.local scripts/import-products.mjs db/catalog/instagram.json <photo folder>
```

This overwrites names, prices, sizes and photos that staff changed in the admin area. Add a version name, such as `hq`, to replace only the photos. After importing on a live site, refresh its cached catalogue:

```bash
vercel cache invalidate --tag products
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests in watch mode |
| `npm run test:run` | Run tests once |
| `npm run coverage` | Run tests once with a coverage report |
| `npm run db:migrate` | Apply new migrations to the database in `.env.local` |
| `npm run staff:grant` | Give or remove a staff role |

## Project layout

| Path | Contents |
|---|---|
| `app/` | Pages, components and API routes; the admin area is in `app/admin` |
| `lib/` | Catalogue, orders, promo codes, permissions, staff, storage and sign-in |
| `db/migrations/` | SQL migrations, applied in filename order |
| `db/catalog/` | The shop's shoes, used by the importer |
| `scripts/` | Migration, staff and product import scripts |
| `neon.ts` | Neon services and storage buckets |
| `docs/admin-plan.md` | Admin area decisions: permissions, roles and order status flow |

## Environments

Each git branch has its own Neon branch, with separate data and staff accounts.

| Git branch | Neon branch |
|---|---|
| `main` | production |
| `staging` | staging |
| `dev` | dev |

Changes move from `dev` to `staging` to `main` through pull requests. GitHub Actions runs the tests and a SonarCloud scan on each one, and Vercel deploys `main`.

```mermaid
flowchart LR
  D[dev] -->|pull request + tests| T[staging] -->|pull request + tests| M[main] --> V[Live site]
```

Migrations are not applied by a deploy. Run them on each Neon branch with that branch's env file:

```bash
node --env-file=.env.vercel.staging scripts/migrate.mjs
```

## Before using it for real sales

- Connect a payment provider. Orders are now saved as paid without any payment.
- Send order emails. Customers only see updates on the site.
- Remove the demo notices from checkout, `/bantuan` and `/syarat`.
- Get the shop's permission to use its photos and contact details.
