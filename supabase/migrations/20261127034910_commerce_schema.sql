-- ARMORA commerce: customer/admin profiles, catalog and orders.
--
-- Access model
--   anon      reads the active catalog.
--   customer  reads/updates own profile (name, phone), reads own orders,
--             creates orders and cancels pending ones through RPCs only, so
--             prices, totals and stock are always computed in the database.
--   admin     reads everything, manages products, changes order status.
-- Sign-up always creates a customer. Promote admins with SQL (see README).
--
-- New public tables are not exposed to the Data API automatically
-- (Supabase change, Oct 2026), so every table below has explicit grants.

-- ---------------------------------------------------------------------------
-- Private schema for helpers (not exposed through the Data API)
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('customer', 'admin');
create type public.product_format as enum (
  'starter_kit',
  'refill',
  'case_only',
  'discovery_set'
);
create type public.order_status as enum (
  'pending',
  'paid',
  'processing',
  'shipped',
  'completed',
  'cancelled'
);
create type public.payment_method as enum ('bank_transfer', 'cod');

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '' check (char_length(full_name) <= 80),
  phone text check (phone is null or phone ~ '^[0-9+() -]{6,20}$'),
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.profiles.role is
  'Authorization role. Changed with SQL only, never derived from user metadata.';

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- full_name is display data only; the role always starts as customer.
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

create function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function private.handle_user_email_change();

-- Users that existed before this migration.
insert into public.profiles (id, email, full_name)
select id, email, left(coalesce(raw_user_meta_data ->> 'full_name', ''), 80)
from auth.users
on conflict (id) do nothing;

-- Role check used by RLS. SECURITY DEFINER avoids recursive RLS on profiles;
-- it only ever answers for the calling user.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------
create table public.scents (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  number text not null,
  name text not null,
  character text not null,
  sort_order smallint not null default 0
);

create table public.products (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  format public.product_format not null,
  scent_id text references public.scents (id) on update cascade on delete restrict,
  name text not null check (char_length(name) between 2 and 120),
  description_id text not null default '' check (char_length(description_id) <= 500),
  description_en text not null default '' check (char_length(description_en) <= 500),
  -- Whole rupiah.
  price integer not null check (price between 0 and 100000000),
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_scent_id_idx on public.products (scent_id);
create index products_active_sort_idx on public.products (sort_order) where is_active;

create trigger products_set_updated_at
before update on public.products
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table public.orders (
  id bigint generated always as identity primary key,
  order_number text not null unique,
  user_id uuid references public.profiles (id) on delete set null,
  status public.order_status not null default 'pending',
  payment_method public.payment_method not null,
  recipient_name text not null check (char_length(recipient_name) between 2 and 80),
  phone text not null check (phone ~ '^[0-9+() -]{6,20}$'),
  address text not null check (char_length(address) between 5 and 300),
  city text not null check (char_length(city) between 2 and 80),
  postal_code text not null check (postal_code ~ '^[0-9]{5}$'),
  notes text check (notes is null or char_length(notes) <= 300),
  subtotal integer not null default 0 check (subtotal >= 0),
  shipping_fee integer not null default 0 check (shipping_fee >= 0),
  total integer generated always as (subtotal + shipping_fee) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_status_created_idx on public.orders (status, created_at desc);

create trigger orders_set_updated_at
before update on public.orders
for each row execute function private.set_updated_at();

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id bigint references public.products (id) on delete set null,
  -- Snapshot at purchase time; later catalog edits do not change old orders.
  product_name text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 20),
  line_total integer generated always as (unit_price * quantity) stored
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

-- Completed/cancelled orders are final; cancelling returns stock.
create function private.handle_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = old.status then
    return new;
  end if;
  if old.status in ('completed', 'cancelled') then
    raise exception 'order_locked'
      using errcode = 'P0001',
            detail = format('Order %s is already %s.', old.order_number, old.status);
  end if;
  if new.status = 'cancelled' then
    update public.products as p
    set stock = p.stock + i.quantity
    from public.order_items as i
    where i.order_id = new.id and i.product_id = p.id;
  end if;
  return new;
end;
$$;

create trigger orders_status_change
before update of status on public.orders
for each row execute function private.handle_order_status_change();

-- ---------------------------------------------------------------------------
-- RPCs (the only way to write orders)
-- ---------------------------------------------------------------------------

-- Shipping rule (keep in sync with src/lib/commerce.ts):
-- flat Rp15.000, free from a Rp300.000 subtotal.
create function public.create_order(items jsonb, shipping jsonb)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_order public.orders;
  v_line record;
  v_product public.products;
  v_subtotal integer := 0;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if jsonb_typeof(items) is distinct from 'array'
     or jsonb_array_length(items) not between 1 and 20 then
    raise exception 'invalid_cart' using errcode = '22023';
  end if;

  insert into public.orders (
    order_number, user_id, payment_method,
    recipient_name, phone, address, city, postal_code, notes
  )
  values (
    'ARM-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-'
      || upper(substr(md5(gen_random_uuid()::text), 1, 6)),
    v_user,
    (shipping ->> 'payment_method')::public.payment_method,
    btrim(shipping ->> 'recipient_name'),
    btrim(shipping ->> 'phone'),
    btrim(shipping ->> 'address'),
    btrim(shipping ->> 'city'),
    btrim(shipping ->> 'postal_code'),
    nullif(btrim(shipping ->> 'notes'), '')
  )
  returning * into v_order;

  -- Merge duplicate lines and lock products in id order (no deadlocks).
  for v_line in
    select (line ->> 'product_id')::bigint as product_id,
           sum((line ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(items) as line
    group by 1
    order by 1
  loop
    if v_line.product_id is null
       or v_line.quantity is null
       or v_line.quantity not between 1 and 20 then
      raise exception 'invalid_quantity' using errcode = '22023';
    end if;

    select * into v_product
    from public.products
    where id = v_line.product_id
    for update;

    if not found or not v_product.is_active then
      raise exception 'product_unavailable'
        using errcode = 'P0001', detail = v_line.product_id::text;
    end if;
    if v_product.stock < v_line.quantity then
      raise exception 'out_of_stock'
        using errcode = 'P0001', detail = v_product.name;
    end if;

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
    values (v_order.id, v_product.id, v_product.name, v_product.price, v_line.quantity);

    update public.products
    set stock = stock - v_line.quantity
    where id = v_product.id;

    v_subtotal := v_subtotal + v_product.price * v_line.quantity;
  end loop;

  update public.orders
  set subtotal = v_subtotal,
      shipping_fee = case when v_subtotal >= 300000 then 0 else 15000 end
  where id = v_order.id
  returning * into v_order;

  return v_order;
end;
$$;

create function public.cancel_my_order(target_order_id bigint)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  update public.orders
  set status = 'cancelled'
  where id = target_order_id
    and user_id = (select auth.uid())
    and status = 'pending'
  returning * into v_order;

  if not found then
    raise exception 'order_not_cancellable' using errcode = 'P0001';
  end if;
  return v_order;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges (EXECUTE is granted to PUBLIC by default)
-- ---------------------------------------------------------------------------
revoke all on function private.set_updated_at() from public;
revoke all on function private.handle_new_user() from public;
revoke all on function private.handle_user_email_change() from public;
revoke all on function private.handle_order_status_change() from public;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

revoke all on function public.create_order(jsonb, jsonb) from public, anon;
revoke all on function public.cancel_my_order(bigint) from public, anon;
grant execute on function public.create_order(jsonb, jsonb) to authenticated;
grant execute on function public.cancel_my_order(bigint) to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security + Data API grants
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.scents enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Start from zero: older projects (and the local stack) still have default
-- privileges that grant ALL on new tables to anon/authenticated, which would
-- make the column-level grants below meaningless.
revoke all on
  public.profiles, public.scents, public.products, public.orders, public.order_items
from anon, authenticated;

grant select, insert, update, delete on
  public.profiles, public.scents, public.products, public.orders, public.order_items
to service_role;

-- profiles: customers may change only their name and phone.
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

create policy "Profiles: read own, admins read all"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select private.is_admin()));

create policy "Profiles: update own"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- scents: public catalog data.
grant select on public.scents to anon, authenticated;

create policy "Scents: everyone can read"
on public.scents for select to anon, authenticated
using (true);

-- products: active items are public; admins manage everything.
grant select on public.products to anon, authenticated;
grant insert (
  slug, format, scent_id, name, description_id, description_en,
  price, stock, is_active, sort_order
) on public.products to authenticated;
grant update (
  scent_id, name, description_id, description_en,
  price, stock, is_active, sort_order
) on public.products to authenticated;

create policy "Products: guests read active"
on public.products for select to anon
using (is_active);

create policy "Products: read active, admins read all"
on public.products for select to authenticated
using (is_active or (select private.is_admin()));

create policy "Products: admins insert"
on public.products for insert to authenticated
with check ((select private.is_admin()));

create policy "Products: admins update"
on public.products for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- orders: read own (or all as admin); only admins change status directly.
grant select on public.orders to authenticated;
grant update (status) on public.orders to authenticated;

create policy "Orders: read own, admins read all"
on public.orders for select to authenticated
using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy "Orders: admins update status"
on public.orders for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- order_items: visible together with their order.
grant select on public.order_items to authenticated;

create policy "Order items: read with their order"
on public.order_items for select to authenticated
using (
  exists (
    select 1
    from public.orders as o
    where o.id = order_items.order_id
      and (o.user_id = (select auth.uid()) or (select private.is_admin()))
  )
);
