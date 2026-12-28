# sepatubysovan

An Indonesian-language shoe store with a customer storefront and a staff admin area.

**Payments are a dummy.** Checkout never charges anyone: every order placed is saved as "Dibayar". Don't use it for real sales.

## What's in it

- **Storefront:** catalogue by brand, product pages, wishlist, cart, checkout, customer accounts and order history.
- **Admin (`/admin`):** overview, orders, products and photos, promo codes, customers, staff and roles. Access is controlled by role permissions, checked on the server.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4 with CSS Modules, and Neon for Postgres, sign-in and file storage.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` with the values for the Neon **dev** branch. Env files are ignored by git; never commit them.

   | Variable | Used for |
   |---|---|
   | `DATABASE_URL` | App queries (pooled connection) |
   | `DATABASE_URL_UNPOOLED` | Migrations and the staff script (direct connection) |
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
| `lib/` | Server modules: catalogue, orders, permissions, staff, storage, auth |
| `db/migrations/` | SQL migrations, applied in filename order |
| `scripts/` | Migration and staff scripts |
| `neon.ts` | Neon services and storage buckets |
| `docs/admin-plan.md` | Admin area decisions: permissions, roles and order status flow |

## Environments

Each git branch has its own Neon branch, with separate data and staff accounts.

| Git branch | Neon branch |
|---|---|
| `main` | production |
| `staging` | staging |
| `dev` | dev |

Changes move from `dev` to `staging` to `main` through pull requests. Migrations have to be applied to each Neon branch.
