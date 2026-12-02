import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { readFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import handler from "../api/handler.js";
test("migration upgrades the existing Turso schema once and preserves tokens and accounts", async () => {
  await mkdir(".tmp", { recursive: true });
  const dir = await mkdtemp(".tmp/migration-"),
    url = "file:" + process.cwd() + "/" + dir + "/db.sqlite";
  const db = createClient({ url });
  try {
    await db.executeMultiple(await readFile("drizzle/0000_lumen.sql", "utf8"));
    await db.execute({
      sql: "INSERT INTO accounts (id,owner,ig_id,username,profile,token,expires_at,refreshed_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
      args: [
        "a",
        "alice",
        "ig",
        "name",
        "{}",
        "existing-encrypted-token",
        1,
        1,
        1,
      ],
    });
    for (let i = 0; i < 2; i++)
      execFileSync(process.execPath, ["scripts/migrate.mjs"], {
        env: { ...process.env, TURSO_DATABASE_URL: url },
        stdio: "pipe",
      });
    assert.equal(
      (await db.execute("SELECT token FROM accounts")).rows[0].token,
      "existing-encrypted-token",
    );
    assert.equal(
      (await db.execute("SELECT count(*) n FROM lumen_migrations")).rows[0].n,
      2,
    );
    assert.ok(
      (await db.execute("PRAGMA table_info(posts)")).rows.some(
        (x) => x.name === "share_to_feed",
      ),
    );
  } finally {
    db.close();
    await rm(dir, { recursive: true, force: true });
  }
});
test("Vercel adapter strips forged identity headers before reading private APIs", async () => {
  const r = await handler.fetch(
    new Request("https://lumen.test/api/uploads", {
      headers: { "oai-authenticated-user-id": "admin" },
    }),
  );
  assert.equal(r.status, 401);
});
