import { describe, it, expect } from "vitest";
import {
  seed,
  transition,
  planShipment,
  marketOptions,
  storeSchema,
} from "./domain";
describe("shipment workflow", () => {
  it("completes a planned harvest through transporter and buyer handoffs", () => {
    let batch = planShipment(seed.batches[1], "Pune");
    batch = transition(batch, "accept", "transporter");
    batch = transition(batch, "pickup", "transporter");
    batch = transition(batch, "arrive", "transporter");
    batch = transition(batch, "receive", "buyer", 825);
    expect(batch.status).toBe("Delivered");
    expect(batch.received).toBe(825);
    expect(batch.events.at(-1)?.text).toContain("difference");
  });
  it("blocks wrong-role actions, skipped stages and duplicate planning", () => {
    expect(() => transition(seed.batches[0], "arrive", "farmer")).toThrow();
    expect(() =>
      transition(seed.batches[1], "receive", "buyer", 850),
    ).toThrow();
    expect(() => planShipment(seed.batches[0], "Mumbai")).toThrow();
  });
  it("requires resolution of an active disruption", () => {
    let batch = transition(seed.batches[0], "delay", "operator");
    expect(() => transition(batch, "arrive", "transporter")).toThrow();
    batch = transition(batch, "reroute", "operator");
    expect(transition(batch, "arrive", "transporter").status).toBe("Arrived");
  });
  it("validates actual received quantity", () => {
    const batch = transition(seed.batches[0], "arrive", "transporter");
    for (const quantity of [0, -1, NaN, 1501])
      expect(() => transition(batch, "receive", "buyer", quantity)).toThrow();
  });
  it("ranks net return instead of gross price and accounts for all deductions", () => {
    const options = marketOptions(seed.batches[0]);
    expect(options[0].name).toBe("Pune");
    expect(options[0].price).toBeLessThan(
      options.find((m) => m.name === "Mumbai")!.price,
    );
    for (const m of options)
      expect(m.net).toBe(m.gross - m.freight - m.fees - m.spoilage);
  });
  it("rejects corrupt persisted state", () => {
    expect(storeSchema.safeParse(seed).success).toBe(true);
    expect(
      storeSchema.safeParse({ version: 1, batches: [{ quantity: -1 }] })
        .success,
    ).toBe(false);
  });
});
