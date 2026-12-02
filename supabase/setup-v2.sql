-- QuiniFut v2 — RLS del esquema `app`. Ejecutar tras `pnpm db:migrate`.
-- La app accede con el rol postgres (Drizzle) y se salta RLS; esto es
-- defensa en profundidad: sin políticas, anon/authenticated no ven nada.
-- (El esquema `app` tampoco está expuesto por la API REST de Supabase.)
do $$
declare tbl text;
begin
  for tbl in select tablename from pg_tables where schemaname = 'app' loop
    execute format('alter table app.%I enable row level security', tbl);
  end loop;
end;
$$;

revoke all on schema app from anon, authenticated;
