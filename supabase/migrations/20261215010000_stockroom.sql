-- Stockroom schema: products and stock movements, owned per user, protected by Row Level Security.
-- On-hand stock is derived from movements by a trigger; clients cannot write it directly.

create table public.stockroom_products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  sku text not null check (sku ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  category text not null check (char_length(btrim(category)) between 1 and 40),
  min_stock integer not null default 0 check (min_stock between 0 and 100000),
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  unique (owner_id, sku)
);

create table public.stockroom_movements (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  product_id uuid not null references public.stockroom_products (id) on delete cascade,
  kind text not null check (kind in ('in', 'out')),
  quantity integer not null check (quantity between 1 and 100000),
  note text not null default '' check (char_length(note) <= 140),
  created_at timestamptz not null default now()
);

create index stockroom_movements_recent_idx on public.stockroom_movements (owner_id, created_at desc);

-- Applies a movement to its product. An exit larger than the stock fails (stock >= 0 check).
create or replace function public.stockroom_apply_movement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.stockroom_products p where p.id = new.product_id and p.owner_id = new.owner_id) then
    raise exception 'Product not found' using errcode = '42501';
  end if;
  update public.stockroom_products
     set stock = stock + case when new.kind = 'in' then new.quantity else -new.quantity end
   where id = new.product_id;
  return new;
exception when check_violation then
  raise exception 'Not enough stock for this exit' using errcode = '23514';
end $$;

create trigger stockroom_movements_apply after insert on public.stockroom_movements
for each row execute function public.stockroom_apply_movement();

alter table public.stockroom_products enable row level security;
alter table public.stockroom_movements enable row level security;

create policy "own products" on public.stockroom_products for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "own movements read" on public.stockroom_movements for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "own movements add" on public.stockroom_movements for insert to authenticated
  with check (owner_id = (select auth.uid()));

revoke all on public.stockroom_products, public.stockroom_movements from anon, authenticated;
-- Column-level grants: stock is never written by clients, and movements are append-only history.
grant select, delete on public.stockroom_products to authenticated;
grant insert (sku, name, category, min_stock) on public.stockroom_products to authenticated;
grant update (sku, name, category, min_stock) on public.stockroom_products to authenticated;
grant select on public.stockroom_movements to authenticated;
grant insert (product_id, kind, quantity, note) on public.stockroom_movements to authenticated;

create or replace function public.stockroom_seed_demo() returns void
language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
  item record;
  pid uuid;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  delete from public.stockroom_products where owner_id = me;
  for item in
    select * from (values
      ('ST-00142', 'Copper fitting 22 mm', 'Plumbing', 20, 34, 20),
      ('ST-00218', 'PVC pipe 40 mm, 3 m', 'Plumbing', 10, 25, 4),
      ('EL-01005', 'LED bulb E27 9 W', 'Electrical', 30, 120, 85),
      ('EL-01177', 'Cable 2.5 mm², 100 m', 'Electrical', 5, 12, 9),
      ('HW-00310', 'Wood screws 4x40 (box)', 'Hardware', 15, 60, 52),
      ('HW-00412', 'Wall anchors 8 mm (box)', 'Hardware', 15, 18, 10),
      ('PT-00077', 'Wall paint white 4 L', 'Paint', 8, 16, 3)
    ) as v(sku, name, category, min_stock, received, used)
  loop
    insert into public.stockroom_products (sku, name, category, min_stock)
    values (item.sku, item.name, item.category, item.min_stock) returning id into pid;
    insert into public.stockroom_movements (product_id, kind, quantity, note) values (pid, 'in', item.received, 'Opening stock');
    insert into public.stockroom_movements (product_id, kind, quantity, note) values (pid, 'out', item.used, 'Orders');
  end loop;
end $$;

revoke all on function public.stockroom_seed_demo() from public, anon;
revoke all on function public.stockroom_apply_movement() from public, anon, authenticated;
grant execute on function public.stockroom_seed_demo() to authenticated;
