-- Staff access. A role is a named set of permissions (see lib/permissions.ts for the list);
-- a staff member is a Neon Auth user with one role. Everyone else is a customer.
create table if not exists roles (
  id          text primary key,              -- stable slug, e.g. tim-pesanan
  name        text not null unique,          -- shown in the admin area
  description text not null default '',
  permissions text[] not null default '{}',
  is_owner    boolean not null default false, -- the Owner role always has every permission
  created_at  timestamptz not null default now()
);

create table if not exists staff_members (
  user_id    text primary key,               -- Neon Auth user id
  role_id    text not null references roles (id),
  added_by   text,                           -- user id of whoever granted it (null: bootstrap script)
  created_at timestamptz not null default now()
);

-- Starting roles from docs/admin-plan.md. Owners can rename, change or add roles later.
insert into roles (id, name, description, permissions, is_owner) values
  ('owner', 'Owner', 'Semua akses, termasuk staf dan role.', '{}', true),
  ('admin-toko', 'Admin Toko', 'Semua akses kecuali staf dan role.',
    '{orders.view,orders.update_status,orders.cancel,orders.edit_tracking,products.view,products.edit,products.stock,products.photos,products.visibility,customers.view,overview.view}', false),
  ('tim-pesanan', 'Tim Pesanan', 'Memproses pesanan: ubah status dan isi resi.',
    '{orders.view,orders.update_status,orders.edit_tracking}', false),
  ('tim-gudang', 'Tim Gudang', 'Melihat pesanan dan mengatur ukuran serta stok.',
    '{orders.view,products.view,products.stock}', false),
  ('tim-katalog', 'Tim Katalog', 'Mengubah detail produk, harga, foto, dan tampil/sembunyi.',
    '{products.view,products.edit,products.photos,products.visibility}', false),
  ('customer-service', 'Customer Service', 'Melihat pesanan dan customer, dan membatalkan pesanan.',
    '{orders.view,orders.cancel,customers.view}', false)
on conflict (id) do nothing;
