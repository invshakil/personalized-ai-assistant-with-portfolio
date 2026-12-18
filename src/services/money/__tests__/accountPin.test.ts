// Pinned accounts: the flag saves, and the account list puts pinned accounts
// first. Runs on the local database under a zz-test- tag and removes what it made.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createAccount, listAccountsWithBalances, updateAccount } from "@/services/money";
import { db } from "@/lib/db";

const TAG = `zz-test-pin-${Date.now()}`;
let aId = "";
let bId = "";
let offId = "";

before(async () => {
  // Names chosen so plain name order would put "a" before "b".
  aId = (await createAccount({ name: `${TAG} a`, type: "CASH" })).id;
  bId = (await createAccount({ name: `${TAG} b`, type: "CASH" })).id;
  offId = (await createAccount({ name: `${TAG} c`, type: "CASH", isActive: false })).id;
});

after(async () => {
  await db.moneyAccount.deleteMany({ where: { name: { startsWith: TAG } } });
});

const ours = async () => (await listAccountsWithBalances()).filter((a) => a.name.startsWith(TAG));

test("a new account is not pinned", async () => {
  const rows = await ours();
  assert.deepEqual(
    rows.map((r) => r.isPinned),
    [false, false, false]
  );
});

test("pinning sorts an account ahead of its unpinned neighbours, inactive ones stay last", async () => {
  await updateAccount(bId, { isPinned: true });
  await updateAccount(offId, { isPinned: true });
  const rows = await ours();
  assert.deepEqual(
    rows.map((r) => r.id),
    [bId, aId, offId]
  );
  assert.equal(rows[0].isPinned, true);
});

test("unpinning puts it back in name order", async () => {
  await updateAccount(bId, { isPinned: false });
  const rows = await ours();
  assert.deepEqual(
    rows.map((r) => r.id),
    [aId, bId, offId]
  );
});

test("a non-boolean isPinned from a request body is ignored", async () => {
  await updateAccount(aId, { isPinned: "yes" as unknown as boolean });
  const a = (await ours()).find((r) => r.id === aId);
  assert.equal(a?.isPinned, false);
});
