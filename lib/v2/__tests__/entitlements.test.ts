import { describe, expect, it } from "vitest";
import { entitlementFromTxn, type PaddleTxn } from "../rules";

const txn = (over: Partial<PaddleTxn> = {}): PaddleTxn => ({
  id: "txn_1",
  status: "completed",
  customData: { app: "quinifut-v2", poolId: 7, userId: "u1" },
  items: [{ price: { id: "pri_1", customData: { tier: "team-50" } } }],
  ...over,
});

describe("entitlementFromTxn", () => {
  it("transacción completada de QuiniFut → entitlement", () => {
    expect(entitlementFromTxn(txn())).toEqual({ poolId: 7, userId: "u1", tier: "team-50", externalId: "txn_1" });
    expect(entitlementFromTxn(txn({ status: "paid" }))?.tier).toBe("team-50");
  });
  it("no concede nada si no está pagada, es de otra app o no trae quiniela/tier válidos", () => {
    expect(entitlementFromTxn(txn({ status: "ready" }))).toBeNull();
    expect(entitlementFromTxn(txn({ customData: { app: "quiniela-mundial", poolId: 7 } }))).toBeNull();
    expect(entitlementFromTxn(txn({ customData: { app: "quinifut-v2", poolId: "x" } }))).toBeNull();
    expect(entitlementFromTxn(txn({ items: [{ price: { id: "p", customData: { tier: "enterprise" } } }] }))).toBeNull();
    expect(entitlementFromTxn(txn({ items: [{ price: null }] }))).toBeNull();
  });
});
