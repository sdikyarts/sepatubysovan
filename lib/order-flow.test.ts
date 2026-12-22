import { describe, expect, it } from "vitest";
import { ORDER_STATUSES, canCancel, flowFor, needsTracking, nextStatus, statusNote } from "./order-flow";

describe("order flow", () => {
  it("sends courier orders through Dikirim", () => {
    expect(flowFor("reguler")).toEqual(["Dibayar", "Dikemas", "Dikirim", "Selesai"]);
    expect(flowFor("express")).toEqual(["Dibayar", "Dikemas", "Dikirim", "Selesai"]);
  });

  it("sends pickup orders through Siap Diambil", () => {
    expect(flowFor("pickup")).toEqual(["Dibayar", "Dikemas", "Siap Diambil", "Selesai"]);
  });

  it("allows exactly one step forward", () => {
    expect(nextStatus("reguler", "Dibayar")).toBe("Dikemas");
    expect(nextStatus("reguler", "Dikemas")).toBe("Dikirim");
    expect(nextStatus("pickup", "Dikemas")).toBe("Siap Diambil");
    expect(nextStatus("pickup", "Siap Diambil")).toBe("Selesai");
  });

  it("has no next step once finished, cancelled or off the flow", () => {
    expect(nextStatus("reguler", "Selesai")).toBeNull();
    expect(nextStatus("reguler", "Dibatalkan")).toBeNull();
    expect(nextStatus("reguler", "Siap Diambil")).toBeNull(); // pickup-only status
    expect(nextStatus("pickup", "Dikirim")).toBeNull(); // courier-only status
  });

  it("only cancels before the order leaves the shop", () => {
    expect(ORDER_STATUSES.filter(canCancel)).toEqual(["Dibayar", "Dikemas"]);
  });

  it("asks for a courier and tracking number only when shipping", () => {
    expect(ORDER_STATUSES.filter(needsTracking)).toEqual(["Dikirim"]);
  });

  it("has a customer note for every status and shipping option", () => {
    for (const status of ORDER_STATUSES) {
      for (const shipping of ["reguler", "pickup"] as const) {
        expect(statusNote(status, shipping)).toMatch(/\S/);
      }
    }
    expect(statusNote("Dikemas", "pickup")).toContain("siap diambil");
    expect(statusNote("Dikemas", "reguler")).toContain("dikirim");
    expect(statusNote("Selesai", "pickup")).toContain("diambil");
  });
});
