import pg from 'pg';

const rawUrl = new URL(process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL);
rawUrl.searchParams.delete('sslmode');
const connectionString = rawUrl.toString();
const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
await client.connect();

const show = async (label, sql) => {
  try {
    const { rows } = await client.query(sql);
    console.log(`\n=== ${label} ===`);
    console.log(JSON.stringify(rows, null, 1).slice(0, 8000));
  } catch (error) {
    console.log(`\n=== ${label} ERROR ===`, error.message);
  }
};

await show(
  'tables',
  `select c.relname, c.relrowsecurity as rls,
     has_table_privilege('anon', c.oid, 'SELECT') anon_sel,
     has_table_privilege('anon', c.oid, 'INSERT') anon_ins,
     has_table_privilege('authenticated', c.oid, 'SELECT') auth_sel,
     has_table_privilege('authenticated', c.oid, 'INSERT') auth_ins,
     has_table_privilege('authenticated', c.oid, 'UPDATE') auth_upd,
     has_table_privilege('authenticated', c.oid, 'DELETE') auth_del
   from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relkind='r'
     and c.relname in ('practice_levels','biomes','student_progress','profiles','activity_logs')
   order by c.relname`,
);

await show(
  'columns',
  `select table_name, column_name, data_type, is_nullable, column_default, is_identity
   from information_schema.columns
   where table_schema='public' and table_name in ('practice_levels','biomes','student_progress')
   order by table_name, ordinal_position`,
);

await show(
  'policies',
  `select tablename, policyname, cmd, roles, qual, with_check
   from pg_policies where schemaname='public'
     and tablename in ('practice_levels','biomes','student_progress','profiles')
   order by tablename, policyname`,
);

await show(
  'triggers',
  `select event_object_table, trigger_name, action_timing, event_manipulation, action_statement
   from information_schema.triggers
   where event_object_schema='public' and event_object_table in ('practice_levels','biomes','student_progress')`,
);

await show(
  'functions',
  `select p.proname, pg_get_function_identity_arguments(p.oid) args, prosecdef
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public'`,
);

await client.end();
