import { createClient } from "@libsql/client";
import { readFile, readdir } from "node:fs/promises";
const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});
await db.execute(
  "CREATE TABLE IF NOT EXISTS lumen_migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
);
for (const name of (await readdir("drizzle"))
  .filter((x) => x.endsWith(".sql"))
  .sort()) {
  if (
    (
      await db.execute({
        sql: "SELECT name FROM lumen_migrations WHERE name=?",
        args: [name],
      })
    ).rows.length
  )
    continue;
  if (
    name === "0000_lumen.sql" &&
    (await db.execute("SELECT name FROM sqlite_master WHERE name='accounts'"))
      .rows.length
  ) {
    await db.execute({
      sql: "INSERT INTO lumen_migrations VALUES (?,?)",
      args: [name, Date.now()],
    });
    continue;
  }
  const sql = await readFile("drizzle/" + name, "utf8");
  await db.batch(
    [
      ...sql
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean)
        .map((sql) => ({ sql, args: [] })),
      {
        sql: "INSERT INTO lumen_migrations VALUES (?,?)",
        args: [name, Date.now()],
      },
    ],
    "write",
  );
  console.log("Applied", name);
}
db.close();
