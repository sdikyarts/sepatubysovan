# sepatubysovan: Admin Area Plan

Status: all 7 steps built, plus promo codes. Payment proof review is not started; payments are still a dummy.
Decisions: the first Owner was `admin@test.com` on every environment, at the owner's request (production has its own Owner since 28 December 2026); many staff types through permission-based roles; order status depends on the shipping option; courier is free text for now.

---

## What admins can do

Every item is grounded in data the site has or will have. No placeholder screens.

### 1. Orders

- See every customer's orders, newest first; filter by status; search by order number, name or email.
- Open an order: the same details the customer sees, plus their account.
- Move the order to its next status (see "Order status" below). The customer sees the new status on Riwayat Pesanan right away.
- When an order is shipped, enter the courier name and tracking number. Both show on the customer's Detail Pesanan.
- Every status change records who made it and when.

### 2. Products

- Products move from `lib/products.ts` into Postgres first, so admin changes actually change the shop.
- Add, edit and hide products: name, brand, gender, price and old price, description, "Detail Barang" specs.
- Manage sizes and mark sizes as sold out (checkout already rejects sold-out sizes on the server).
- Upload product photos to the Neon Object Storage bucket, reorder them, choose the main image.

### 3. Customers (read only)

- Accounts with name, email, phone, sign-up date and number of orders; open one to see their orders.
- No password or account editing; that stays with Better Auth.

### 4. Overview

- Real numbers only, counted from the database: orders waiting for action, today's orders and revenue, sold-out sizes.
- No invented charts or percentages.

### 5. Promo codes

- Create codes that take off a percentage or a fixed amount, with an optional maximum, minimum spend, end date and total quota, and a once-per-account rule.
- The discount applies to products, never to shipping. The server checks the code again when the order is placed.
- Codes are never deleted or renamed, because past orders point to them. Staff turn them off instead.
- Cancelling an order gives its use of the code back.

### Later, only if wanted

- Payment proof review, if manual bank transfer is added.

---

## Who counts as staff: permissions and roles

Roles are not hard-coded. A role is a named set of permissions, so new staff types can be added from the admin area later without code changes.

### Permissions

| Area | Permissions |
|---|---|
| Orders | view, update status, cancel, edit tracking |
| Products | view, edit details and prices, manage sizes and stock, manage photos, hide or show |
| Promo codes | view, create and edit |
| Customers | view (contact details are personal data, so this is a separate permission) |
| Staff | manage staff and roles (owner level) |
| Overview | view sales numbers |

### Starting roles (rename, change or add more later)

| Role | Can do |
|---|---|
| Owner | Everything, including staff and roles |
| Admin Toko | Everything except staff and roles |
| Tim Pesanan | View orders, update status, add tracking |
| Tim Gudang | View orders, manage sizes and stock |
| Tim Katalog | Edit product details, prices, photos, hide or show |
| Customer Service | View orders, customers and promo codes, cancel orders; no catalogue access |

Customer stays the default for every new sign-up and has no admin access.

### Safety rules

- Every admin page and every admin API checks permissions on the server; hiding a link is not protection.
- The sidebar shows each person only the pages their role allows, and only pages that exist.
- The last Owner cannot be removed or demoted, so the shop can never lock itself out.
- Staff accounts are separate per environment; a dev admin is not a production admin.
- New sign-ups can never make themselves staff. Staff access is granted by an Owner (or, for the first Owner, by a script run against that environment's database).

---

## Order status, by shipping option

**Reguler and Express (courier delivery)**
Dibayar → Dikemas → Dikirim → Selesai

**Pick-Up (Toko Semarang)**
Dibayar → Dikemas → Siap Diambil → Selesai (when the customer collects it)

**Both**
- Dibatalkan is only allowed before Dikirim or Siap Diambil.
- Staff can only move an order to the next valid step for its shipping type (a pick-up order can never be "Dikirim").
- Customers see the same status words and a matching note, for example "Pesanan siap diambil di Toko Semarang".

**Courier:** not decided yet, so it is free text. When an order moves to Dikirim, staff type the courier name and tracking number. A courier dropdown can replace the text field once couriers are chosen.

---

## How it looks: the sepatubysovan style, tuned for work

Design read: internal operations tool for shop staff, in the sepatubysovan visual language. Dials: ENERGY 1 / RHYTHM 1 / MOTION 1 (calm, predictable, fast to scan; staff repeat the same tasks all day).

- Poppins in the existing weights (Bold for titles, SemiBold for labels, Medium for text).
- Palette: navy `#204478` for primary actions, black `#0f0f0f` text, greys for secondary text, `#fafafa` background.
- One accent: orange `#dc5722`, only for "needs action" (for example orders waiting to be processed), so it stands out. Magenta stays a storefront colour.
- Left sidebar listing only pages that exist. Not frosted; the frosted blur stays a storefront signature.
- Tables, not card grids, for orders, products and customers (staff scan rows). Same 8px radius, buttons and 200ms hover timing as the shop.
- Status labels reuse the Riwayat Pesanan styling so staff and customers see the same words.
- Every list has loading, empty and error states (with a retry).
- Indonesian, like the store. Desktop first, like the store.

---

## Build order

1. Permissions, roles, protected `/admin` area; sidebar shows only what each role can use.
2. Orders, with the status flows above.
3. Products moved into Postgres; the storefront reads from the database.
4. Product editor and photos.
5. Customers.
6. Staff and role management.
7. Overview.

Each step ships working before the next: migration on all three Neon branches (production, staging, dev), end-to-end tests including permission checks, and the antislop Delivery Gate.
