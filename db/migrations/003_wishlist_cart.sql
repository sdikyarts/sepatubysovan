-- Signed-in customers' wishlist and cart (guests keep theirs in the browser until they sign in).
create table if not exists wishlist_items (
  user_id    text not null,                 -- Neon Auth user id
  product_id text not null,
  created_at timestamptz not null default clock_timestamp(), -- per-row time keeps "added" order
  primary key (user_id, product_id)
);

create table if not exists cart_items (
  user_id    text not null,
  product_id text not null,
  size       text not null,
  quantity   integer not null check (quantity between 1 and 99),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, product_id, size)
);
