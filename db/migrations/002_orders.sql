-- Orders placed by signed-in customers. Prices are copied at purchase time so later
-- catalogue price changes never rewrite an existing order.
create table if not exists orders (
  id            text primary key,              -- e.g. SBS-20261222-4821
  user_id       text not null,                 -- Neon Auth user id
  status        text not null default 'Sedang Diproses',
  shipping      text not null,                 -- reguler | express | pickup
  payment       text not null,                 -- gopay, bca, visa, ...
  contact       jsonb not null,
  address       jsonb,                         -- null for store pickup
  shipping_cost integer not null,
  total         integer not null,
  created_at    timestamptz not null default now()
);
create index if not exists orders_user_created_idx on orders (user_id, created_at desc);

create table if not exists order_items (
  order_id   text not null references orders (id) on delete cascade,
  product_id text not null,
  size       text not null,
  quantity   integer not null check (quantity > 0),
  unit_price integer not null,
  primary key (order_id, product_id, size)
);
