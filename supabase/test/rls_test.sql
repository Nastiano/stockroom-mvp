\set ON_ERROR_STOP on
\set alice '11111111-1111-1111-1111-111111111111'
\set bob   '22222222-2222-2222-2222-222222222222'
set role authenticated;
select set_config('request.jwt.claim.sub', :'alice', false);
select public.stockroom_seed_demo();
do $$ begin
  assert (select count(*) from public.stockroom_products) = 7, '7 products';
  assert (select stock from public.stockroom_products where sku = 'ST-00142') = 14, 'stock derived from movements';
  assert (select count(*) from public.stockroom_products where stock <= min_stock) = 4, '4 low-stock products';
end $$;
-- An exit larger than the stock is refused and changes nothing.
do $$ begin
  begin
    insert into public.stockroom_movements (product_id, kind, quantity) select id, 'out', 999 from public.stockroom_products where sku = 'PT-00077';
    raise exception 'oversized exit accepted';
  exception when check_violation then null; end;
  assert (select stock from public.stockroom_products where sku = 'PT-00077') = 13;
end $$;
-- Clients cannot write stock directly, nor edit or delete history.
do $$ begin
  begin update public.stockroom_products set stock = 9999; raise exception 'stock writable';
  exception when insufficient_privilege then null; end;
  begin update public.stockroom_movements set quantity = 1; raise exception 'history editable';
  exception when insufficient_privilege then null; end;
  begin insert into public.stockroom_products (sku, name, category) values ('bad sku', 'x', 'y'); raise exception 'bad sku accepted';
  exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub', :'bob', false);
do $$ begin
  assert (select count(*) from public.stockroom_products) = 0, 'bob sees nothing';
  assert (select count(*) from public.stockroom_movements) = 0, 'bob sees no history';
  begin
    reset role;
    perform set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
    set role authenticated;
    insert into public.stockroom_movements (product_id, kind, quantity)
      values ((select id from public.stockroom_products where false), 'in', 1);
  exception when not_null_violation then null; end;
end $$;
reset role;
-- Bob moving Alice's product: the trigger rejects it even if he knows the id.
do $$ declare pid uuid; begin
  select id into pid from public.stockroom_products where owner_id = '11111111-1111-1111-1111-111111111111' limit 1;
  set role authenticated;
  begin insert into public.stockroom_movements (product_id, kind, quantity) values (pid, 'in', 5); raise exception 'cross-owner movement accepted';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set role anon;
do $$ begin
  begin perform 1 from public.stockroom_products; raise exception 'anon can read';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'stockroom RLS tests passed' as result;
