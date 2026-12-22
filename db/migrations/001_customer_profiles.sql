-- Extra customer details that Better Auth's user record doesn't hold.
-- user_id is the Neon Auth user id (neon_auth schema).
create table if not exists customer_profiles (
  user_id    text primary key,
  phone      text not null,
  updated_at timestamptz not null default now()
);
