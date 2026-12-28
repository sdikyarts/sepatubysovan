-- Promo codes, issued by staff with promos.manage. A discount applies to the products, never
-- to shipping. Usage is counted from orders, so a cancelled order gives its use back.
create table if not exists promo_codes (
  code              text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  kind              text not null check (kind in ('percent', 'amount')),
  value             integer not null check (value > 0),             -- percent (1-100) or IDR
  max_discount      integer check (max_discount > 0),               -- IDR cap, percent codes only
  min_subtotal      integer not null default 0 check (min_subtotal >= 0),
  starts_on         date not null,                                  -- first valid day, Jakarta time
  ends_on           date,                                           -- last valid day; null = no end
  usage_limit       integer check (usage_limit > 0),                -- total orders; null = unlimited
  once_per_customer boolean not null default true,
  active            boolean not null default true,
  created_by        text not null,                                  -- staff user id
  created_by_name   text not null,
  updated_by_name   text not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100),
  check (ends_on is null or ends_on >= starts_on)
);

alter table orders add column if not exists promo_code text references promo_codes (code);
alter table orders add column if not exists discount integer not null default 0 check (discount >= 0);
create index if not exists orders_promo_code_idx on orders (promo_code) where promo_code is not null;

-- Owner always has every permission. Admin Toko issues codes; Customer Service can look them up.
update roles set permissions = permissions || '{promos.view,promos.manage}'
where id = 'admin-toko' and not permissions && '{promos.view,promos.manage}'::text[];
update roles set permissions = permissions || '{promos.view}'
where id = 'customer-service' and not permissions && '{promos.view}'::text[];
