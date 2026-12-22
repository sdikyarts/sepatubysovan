-- Order status flow by shipping option (docs/admin-plan.md):
--   courier (reguler, express): Dibayar → Dikemas → Dikirim → Selesai
--   pickup:                     Dibayar → Dikemas → Siap Diambil → Selesai
--   Dibatalkan only before Dikirim / Siap Diambil.
update orders set status = 'Dibayar' where status = 'Sedang Diproses';
alter table orders alter column status set default 'Dibayar';
alter table orders add constraint orders_status_check
  check (status in ('Dibayar', 'Dikemas', 'Dikirim', 'Siap Diambil', 'Selesai', 'Dibatalkan'));

-- Courier is free text until couriers are chosen.
alter table orders add column if not exists courier text;
alter table orders add column if not exists tracking_number text;
alter table orders add column if not exists updated_at timestamptz not null default now();

create index if not exists orders_status_created_idx on orders (status, created_at desc);

-- Who changed what, and when. actor_* is null for the customer placing the order.
create table if not exists order_events (
  id            bigint generated always as identity primary key,
  order_id      text not null references orders (id) on delete cascade,
  status        text not null,
  note          text,
  actor_user_id text,
  actor_name    text,
  created_at    timestamptz not null default clock_timestamp()
);
create index if not exists order_events_order_idx on order_events (order_id, created_at);

-- History for orders placed before this migration.
insert into order_events (order_id, status, note, created_at)
select o.id, 'Dibayar', 'Pesanan dibuat', o.created_at
from orders o
where not exists (select 1 from order_events e where e.order_id = o.id);
