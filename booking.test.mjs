// Run with node --test booking.test.mjs. Exercise the actual migration index
// against a disposable SQLite table without signing into a live project.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

function setup(t) {
  const dir = new URL("./supabase/migrations/", import.meta.url);
  const sql = readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => readFileSync(new URL(name, dir), "utf8"))
    .join("\n");
  const index = sql.match(/CREATE UNIQUE INDEX\s+\w+\s+ON public\.appointments\s*\([^;]+?\)\s+WHERE[^;]+;/i);
  assert.ok(index, "Expected a conditional unique index on appointments");
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE appointments (provider_id TEXT, appointment_date TEXT, time_slot TEXT, status TEXT)");
  db.exec(index[0].replace("public.appointments", "appointments"));
  return db;
}

test("two requests cannot reserve the same provider, day and time", (t) => {
  const db = setup(t);
  const book = db.prepare("INSERT INTO appointments VALUES (?, ?, ?, 'Confirmed')");
  book.run("A", "2026-01-07", "10:00");
  assert.throws(() => book.run("A", "2026-01-07", "10:00"), /UNIQUE constraint/);
  book.run("B", "2026-01-07", "10:00");
  book.run("A", "2026-01-08", "10:00");
  book.run("A", "2026-01-07", "11:00");
  assert.equal(db.prepare("SELECT count(*) AS n FROM appointments").get().n, 4);
});

test("cancellation releases a slot while a completed booking keeps it", (t) => {
  const db = setup(t);
  const book = db.prepare("INSERT INTO appointments VALUES ('A', '2026-01-07', '10:00', ?)");
  book.run("Confirmed");
  db.exec("UPDATE appointments SET status = 'Cancelled'");
  book.run("Completed");
  assert.throws(() => book.run("Confirmed"), /UNIQUE constraint/);
});
