-- Customers can save an address on their profile; checkout fills it in.
-- Same shape as orders.address. Phone becomes optional so an address can be saved without one.
alter table customer_profiles add column if not exists address jsonb;
alter table customer_profiles alter column phone drop not null;
