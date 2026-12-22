-- Products move from lib/products.ts into Postgres so the admin area can edit the shop.
-- Seeded with the catalogue as it was in code.
create table if not exists products (
  id         text primary key,                    -- also the URL slug, e.g. mrcx3fd
  brand      text not null,
  brand_slug text not null,
  gender     text not null check (gender in ('Men', 'Women', 'Unisex')),
  name       text not null,
  image      text not null,                       -- main photo URL
  price      integer not null check (price > 0),
  old_price  integer not null check (old_price > 0),
  sizes      text[] not null default '{}',        -- EU sizes offered
  sold_out   text[] not null default '{}',        -- subset of sizes that can't be bought
  details    jsonb not null default '[]',         -- "Detail Barang" rows: [[label, value], ...]
  visible    boolean not null default true,       -- hidden products leave the storefront
  position   integer not null default 0,          -- display order (lower first)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_visible_position_idx on products (visible, position);

insert into products (id, brand, brand_slug, gender, name, image, price, old_price, sizes, sold_out, details, position) values
  ('mrcx3fd', 'New Balance', 'new-balance', 'Men', 'New Balance MRCX3FD', '/home/new-balance-mrcx3fd.png', 1789000, 3399000,
    '{40,41,42,43,44}', '{43}',
    '[["Jenis", "Sepatu Lari"],
      ["Berat (Ukuran 42 (EU))", "200–205 gram"],
      ["Warna", "Black, Gold"],
      ["Heel-to-Toe Drop", "6 mm / 9 mm"],
      ["Tinggi Sol (Stack)", "29,5 / 23,5 mm"],
      ["Estimasi Ketahanan", "~560 km"],
      ["Pelat Karbon / Nilon", "Tidak Ada"],
      ["Busa Midsole", "FuelCell penuh (tingkat keempukan 9,5 HA di uji lab)"],
      ["Material Upper", "_Engineered knit_ berpori dengan lapisan _no-sew_"],
      ["Lidah & Kerah Sepatu", "Lidah _semi-gusseted_, kerah tumit berlapis busa"],
      ["Outsole", "Karet _blown rubber_ (tumit & depan), busa terbuka di tengah"]]', 1),
  ('u-cielo-x1-2-0', 'HOKA', 'hoka', 'Men', 'U Cielo X1 2.0', '/home/hoka-cielo-x1.png', 1555000, 4799000, '{40,41,42,43,44}', '{}', '[]', 2),
  ('puma-x-playstation', 'Puma', 'puma', 'Women', 'Puma x PlayStation®', '/home/puma-playstation.png', 595000, 1599000, '{40,41,42,43,44}', '{}', '[]', 3),
  ('adizero-evo-sl-m', 'Adidas', 'adidas', 'Men', 'Adidas Adizero EVO SL M', '/home/adidas-adizero-evo-sl.png', 1595000, 2500000, '{40,41,42,43,44}', '{}', '[]', 4),
  ('256009-bbk', 'Skechers', 'skechers', 'Unisex', 'Skechers 256009/BBK', '/home/skechers-256009.png', 795000, 1899000, '{40,41,42,43,44}', '{}', '[]', 5)
on conflict (id) do nothing;
