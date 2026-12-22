import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/test/fake-db";
import type { OrderStatus, ShippingId } from "./order-flow";
import type { Permission, StaffAccess } from "./permissions";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeDb> | null }));
vi.mock("@/lib/db", () => ({
  get db() {
    return fake.current!.db;
  },
  containsPattern: (t: string) => `%${t}%`,
}));

import { changeOrderStatus, OrderActionError, updateTracking } from "./admin-orders";

const staff = (permissions: Permission[]) => ({
  id: "u-staff", name: "Rina",
  access: { roleId: "r", roleName: "Tim", isOwner: false, permissions } as StaffAccess,
});
const everything = staff(["orders.view", "orders.update_status", "orders.cancel", "orders.edit_tracking"]);

/** One order in the given state; `updateRows` is how many rows the guarded UPDATE changes. */
function orderInDb(status: OrderStatus, shipping: ShippingId = "reguler", updateRows = 1) {
  const db = createFakeDb();
  const now = new Date("2026-12-01T03:00:00Z");
  db.answer((sql) => {
    if (sql.includes("from orders o left join")) {
      return { rows: [{
        id: "SBS-1", status, shipping, payment: "bca", contact: { name: "Ani", email: "ani@test.com" }, address: null,
        shipping_cost: 0, total: 100, courier: null, tracking_number: null, created_at: now, updated_at: now,
        items: [], events: [], user_id: "u-ani", account_id: "u-ani", account_name: "Ani", account_email: "ani@test.com",
      }] };
    }
    if (sql.startsWith("update orders")) return { rows: [], rowCount: updateRows };
    return undefined;
  });
  fake.current = db;
  return db;
}

const fails = async (promise: Promise<unknown>, message: RegExp, status: number) => {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(OrderActionError);
  expect((error as OrderActionError).message).toMatch(message);
  expect((error as OrderActionError).status).toBe(status);
};

describe("changeOrderStatus", () => {
  beforeEach(() => void orderInDb("Dibayar"));

  it("returns 404 for an unknown order", async () => {
    const db = createFakeDb();
    fake.current = db;
    await fails(changeOrderStatus(everything, "nope", { from: "Dibayar", to: "Dikemas" }), /tidak ditemukan/, 404);
  });

  it("refuses when the order moved since the staff member loaded it", () =>
    fails(changeOrderStatus(everything, "SBS-1", { from: "Dikemas", to: "Dikirim" }), /sudah berubah/, 409));

  it("needs the matching permission", async () => {
    await fails(changeOrderStatus(staff(["orders.view"]), "SBS-1", { from: "Dibayar", to: "Dikemas" }), /tidak bisa mengubah status/, 403);
    await fails(changeOrderStatus(staff(["orders.update_status"]), "SBS-1", { from: "Dibayar", to: "Dibatalkan" }), /tidak bisa membatalkan/, 403);
  });

  it("only allows the next step of the order's own flow", async () => {
    await fails(changeOrderStatus(everything, "SBS-1", { from: "Dibayar", to: "Selesai" }), /tidak sesuai alur/, 400);
    orderInDb("Dikemas", "pickup");
    await fails(changeOrderStatus(everything, "SBS-1", { from: "Dikemas", to: "Dikirim" }), /tidak sesuai alur/, 400);
  });

  it("can't cancel once the order has shipped", async () => {
    orderInDb("Dikirim");
    await fails(changeOrderStatus(everything, "SBS-1", { from: "Dikirim", to: "Dibatalkan" }), /tidak bisa dibatalkan/, 400);
  });

  it("requires courier and tracking number to ship, within 60 characters", async () => {
    orderInDb("Dikemas");
    await fails(changeOrderStatus(everything, "SBS-1", { from: "Dikemas", to: "Dikirim", courier: "JNE" }), /Isi nama kurir/, 400);
    await fails(changeOrderStatus(everything, "SBS-1", { from: "Dikemas", to: "Dikirim", courier: "x".repeat(61), trackingNumber: "1" }), /maksimal 60/, 400);
    await fails(changeOrderStatus(staff(["orders.update_status"]), "SBS-1", { from: "Dikemas", to: "Dikirim", courier: "JNE", trackingNumber: "1" }), /mengisi kurir/, 403);
  });

  it("ships the order and logs courier, tracking and note in one transaction", async () => {
    const db = orderInDb("Dikemas");
    await changeOrderStatus(everything, "SBS-1", { from: "Dikemas", to: "Dikirim", courier: " JNE ", trackingNumber: "123", note: " fragile " });
    const sql = db.statements();
    expect(sql).toContain("begin");
    expect(sql).toContain("commit");
    const update = db.calls.find((c) => c.sql.startsWith("update orders"));
    expect(update?.params).toEqual(["Dikirim", "JNE", "123", "SBS-1", "Dikemas"]);
    const event = db.calls.find((c) => c.sql.startsWith("insert into order_events"));
    expect(event?.params).toEqual(["SBS-1", "Dikirim", "JNE · 123 · fragile", "u-staff", "Rina"]);
    expect(db.client.release).toHaveBeenCalled();
  });

  it("rolls back when someone else changed the order first", async () => {
    const db = orderInDb("Dibayar", "reguler", 0);
    await fails(changeOrderStatus(everything, "SBS-1", { from: "Dibayar", to: "Dikemas" }), /sudah berubah/, 409);
    expect(db.statements()).toContain("rollback");
    expect(db.statements()).not.toContain("commit");
    expect(db.client.release).toHaveBeenCalled();
  });

  it("cancels a paid order", async () => {
    const db = orderInDb("Dibayar");
    await changeOrderStatus(everything, "SBS-1", { from: "Dibayar", to: "Dibatalkan" });
    expect(db.calls.find((c) => c.sql.startsWith("insert into order_events"))?.params[1]).toBe("Dibatalkan");
  });
});

describe("updateTracking", () => {
  it("needs permission and both fields", async () => {
    orderInDb("Dikirim");
    await fails(updateTracking(staff(["orders.view"]), "SBS-1", { courier: "JNE", trackingNumber: "1" }), /mengisi kurir/, 403);
    await fails(updateTracking(everything, "SBS-1", { courier: "JNE" }), /Isi nama kurir/, 400);
  });

  it("only edits orders that are Dikirim", async () => {
    orderInDb("Dikemas", "reguler", 0);
    await fails(updateTracking(everything, "SBS-1", { courier: "JNE", trackingNumber: "1" }), /saat pesanan berstatus Dikirim/, 409);
  });

  it("records the corrected tracking number", async () => {
    const db = orderInDb("Dikirim");
    await updateTracking(everything, "SBS-1", { courier: "SiCepat", trackingNumber: "999" });
    expect(db.calls.find((c) => c.sql.startsWith("insert into order_events"))?.params[1]).toBe("Resi diubah: SiCepat · 999");
  });
});
