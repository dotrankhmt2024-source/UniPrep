// Run from repository root with @electric-sql/pglite on NODE_PATH.
// Apply migrations in an empty in-memory PostgreSQL database, without app credentials.
const { PGlite } = require("@electric-sql/pglite");
const fs = require("node:fs"),
  path = require("node:path");
const ts = require(path.resolve("backend/node_modules/typescript"));
async function generate() {
  const db = new PGlite();
  const dir = "backend/src/database/migrations";
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".ts"))
    .sort();
  for (const file of files) {
    const src = fs.readFileSync(path.join(dir, file), "utf8");
    const code = ts.transpile(src, {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    });
    const mod = {};
    new Function("exports", code)(mod);
    const Migration = Object.values(mod).find((c) => c.prototype?.up);
    await new Migration().up({ query: (sql) => db.exec(sql) });
  }
  const query = async (sql) => (await db.query(sql)).rows;
  const tables = {};
  for (const { name } of await query(
    "SELECT tablename AS name FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
  ))
    tables[name] = { columns: [], keys: [], indexes: [] };
  for (const {
    tbl,
    ...col
  } of await query(`SELECT a.attrelid::regclass::text tbl,a.attname name,format_type(a.atttypid,a.atttypmod) AS type,
 a.attnotnull required,pg_get_expr(d.adbin,d.adrelid) AS def
 FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON a.attrelid=d.adrelid AND d.adnum=a.attnum
 WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`))
    tables[tbl].columns.push(col);
  for (const {
    tbl,
    ...key
  } of await query(`SELECT conrelid::regclass::text tbl,conname name,contype kind,pg_get_constraintdef(oid) AS def,
 ARRAY(SELECT attname FROM unnest(conkey) k JOIN pg_attribute ON attrelid=conrelid AND attnum=k) cols,
 CASE WHEN contype='f' THEN confrelid::regclass::text END target,
 ARRAY(SELECT attname FROM unnest(confkey) k JOIN pg_attribute ON attrelid=confrelid AND attnum=k) refs
 FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype IN ('p','u','f','c') ORDER BY conname`))
    tables[tbl].keys.push(key);
  for (const { tbl, ...idx } of await query(
    `SELECT tablename tbl,indexname name,indexdef AS def FROM pg_indexes WHERE schemaname='public' ORDER BY indexname`,
  ))
    tables[tbl].indexes.push(idx);
  await db.close();
  const all = Object.values(tables);
  console.log(
    Object.keys(tables).join(" "),
    all.length,
    all.flatMap((t) => t.columns).length,
    all.flatMap((t) => t.keys).filter((k) => k.target).length,
    all.flatMap((t) => t.indexes).length,
  );
  console.log(tables.courses.keys.filter((k) => k.target));
  fs.writeFileSync(
    "frontend/public/project-schema.js",
    "const schema = " +
      JSON.stringify({ revision: files.at(-1).split("-")[0], tables }) +
      ";\n",
  );
}
generate().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
