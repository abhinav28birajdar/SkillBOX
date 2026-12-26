import { writeFileSync } from "node:fs";
export async function generate(db) {
  const type = (s) =>
    s.startsWith("_")
      ? type(s.slice(1)) + "[]"
      : s === "bool"
        ? "boolean"
        : s.startsWith("int")
          ? "number"
          : s === "void"
            ? "undefined"
            : "string";
  let tables = {},
    functions = [];
  for (const {
    table_name: t,
    column_name: c,
    udt_name: u,
    is_nullable: n,
    column_default: d,
    is_identity: i,
  } of (
    await db.query(
      "select * from information_schema.columns where table_schema='public' order by table_name,ordinal_position",
    )
  ).rows) {
    const table = (tables[t] ??= { row: [], ins: [] });
    const value = ":" + type(u) + (n === "YES" ? "|null" : "");
    table.row.push(c + value);
    table.ins.push(c + (n === "YES" || d || i === "YES" ? "?" : "") + value);
  }
  for (const f of (
    await db.query(
      "select proname,proargnames,proargtypes::oid[] as args,pronargdefaults,prorettype from pg_proc where pronamespace='public'::regnamespace order by proname",
    )
  ).rows) {
    const get = async (oid) =>
      type(
        (await db.query("select typname from pg_type where oid=$1", [oid]))
          .rows[0].typname,
      );
    const args = await Promise.all(
      f.args.map(
        async (o, i) =>
          f.proargnames[i] +
          (i >= f.args.length - f.pronargdefaults ? "?" : "") +
          ":" +
          (await get(o)),
      ),
    );
    functions.push(
      f.proname +
        ": {Args:{" +
        args.join(";") +
        "};Returns:" +
        (f.proname === "thread_summary"
          ? "{tid:string;unread:number;latest:string|null}[]"
          : f.proname === "standings"
            ? "{handle:string;points:number}[]"
            : f.proname === "person"
              ? "Pick<Row<'profiles'>,'id'|'name'|'username'|'bio'|'skills'|'avatar'>[]"
              : await get(f.prorettype)) +
        "}",
    );
  }
  writeFileSync(
    "types/skillbox.ts",
    `// Generated from the migrated PostgreSQL catalog by npm run types:db.
export type Row<T extends keyof Tables> = Tables[T]['Row']
type Tables={${Object.entries(tables)
      .map(
        ([t, x]) =>
          t +
          ": {Row:{" +
          x.row.join(";") +
          "};Insert:{" +
          x.ins.join(";") +
          '};Update:Partial<Tables["' +
          t +
          '"]["Insert"]>;Relationships:[]}',
      )
      .join(";\n")}}
export type Database={public:{Tables:Tables;Views:Record<never,never>;Functions:{${functions.join(";\n")}};Enums:Record<never,never>;CompositeTypes:Record<never,never>}}`,
  );
}
