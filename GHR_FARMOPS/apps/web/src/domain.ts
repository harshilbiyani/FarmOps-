import { z } from "zod";

export const roleSchema = z.enum([
  "farmer",
  "transporter",
  "buyer",
  "operator",
]);
export type Role = z.infer<typeof roleSchema>;
export const statusSchema = z.enum([
  "Ready to plan",
  "Awaiting driver",
  "Pickup scheduled",
  "In transit",
  "Arrived",
  "Delivered",
]);
export type Status = z.infer<typeof statusSchema>;
export const batchSchema = z.object({
  id: z.string(),
  crop: z.enum(["Tomato", "Onion", "Potato", "Wheat"]),
  variety: z.string(),
  quantity: z.number().positive().max(3000),
  grade: z.enum(["A", "B"]),
  harvestedAt: z.string(),
  origin: z.string().min(2),
  status: statusSchema,
  destination: z.string().optional(),
  freight: z.number().optional(),
  delayed: z.boolean().default(false),
  received: z.number().optional(),
  events: z.array(z.object({ text: z.string(), time: z.string() })),
});
export type Batch = z.infer<typeof batchSchema>;
export const storeSchema = z.object({
  version: z.literal(1),
  batches: z.array(batchSchema),
  available: z.boolean(),
});
export type Store = z.infer<typeof storeSchema>;
export const STORAGE_KEY = "agribridge-demo-v1";
export const seed: Store = {
  version: 1,
  available: true,
  batches: [
    {
      id: "AB-0127",
      crop: "Tomato",
      variety: "Abhinav",
      quantity: 1500,
      grade: "A",
      harvestedAt: "2026-09-18",
      origin: "Nashik, Maharashtra",
      status: "In transit",
      destination: "Pune",
      freight: 4200,
      delayed: false,
      events: [
        { text: "Harvest registered by Ravi Patil", time: "18 Sep, 6:30 am" },
        { text: "Pune market selected", time: "18 Sep, 7:15 am" },
        { text: "Ramesh accepted the trip", time: "18 Sep, 7:40 am" },
        { text: "1,500 kg loaded. Journey started.", time: "18 Sep, 9:10 am" },
      ],
    },
    {
      id: "AB-0128",
      crop: "Onion",
      variety: "Nashik red",
      quantity: 850,
      grade: "A",
      harvestedAt: "2026-09-18",
      origin: "Nashik, Maharashtra",
      status: "Ready to plan",
      delayed: false,
      events: [
        { text: "Harvest registered by Ravi Patil", time: "18 Sep, 8:15 am" },
      ],
    },
    {
      id: "AB-0124",
      crop: "Potato",
      variety: "Kufri Jyoti",
      quantity: 1200,
      grade: "B",
      harvestedAt: "2026-09-16",
      origin: "Nashik, Maharashtra",
      status: "Delivered",
      destination: "Nashik",
      freight: 1200,
      delayed: false,
      received: 1200,
      events: [
        { text: "Harvest registered", time: "16 Sep, 7:00 am" },
        { text: "1,200 kg accepted by buyer", time: "17 Sep, 11:45 am" },
      ],
    },
  ],
};
export const markets = [
  {
    name: "Pune",
    market: "Gultekdi APMC",
    distance: 210,
    hours: "4h 20m",
    price: 32,
    freight: 4200,
    fees: 600,
    lossRate: 0.02,
  },
  {
    name: "Mumbai",
    market: "Vashi APMC",
    distance: 185,
    hours: "5h 10m",
    price: 34,
    freight: 6500,
    fees: 850,
    lossRate: 0.065,
  },
  {
    name: "Nashik",
    market: "Nashik APMC",
    distance: 18,
    hours: "45m",
    price: 28,
    freight: 1200,
    fees: 400,
    lossRate: 0.005,
  },
];
export function marketOptions(batch: Batch) {
  const factor =
    { Tomato: 1, Onion: 0.74, Potato: 0.65, Wheat: 0.9 }[batch.crop] *
    (batch.grade === "A" ? 1 : 0.9);
  return markets
    .map((m) => {
      const price = Math.round(m.price * factor * 100) / 100;
      const gross = Math.round(price * batch.quantity);
      const spoilage = Math.round(gross * m.lossRate);
      return {
        ...m,
        price,
        gross,
        spoilage,
        net: gross - m.freight - m.fees - spoilage,
      };
    })
    .sort((a, b) => b.net - a.net);
}
export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
export const weight = (n: number) => new Intl.NumberFormat("en-IN").format(n);
export const now = () =>
  new Date().toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
export type Action =
  | "accept"
  | "pickup"
  | "arrive"
  | "receive"
  | "delay"
  | "reroute";
const transitions: Record<
  Exclude<Action, "delay" | "reroute">,
  { role: Role; from: Status; to: Status; text: string }
> = {
  accept: {
    role: "transporter",
    from: "Awaiting driver",
    to: "Pickup scheduled",
    text: "Ramesh accepted the transport request",
  },
  pickup: {
    role: "transporter",
    from: "Pickup scheduled",
    to: "In transit",
    text: "Pickup checked and produce loaded. Journey started.",
  },
  arrive: {
    role: "transporter",
    from: "In transit",
    to: "Arrived",
    text: "Driver arrived. Buyer receipt pending.",
  },
  receive: {
    role: "buyer",
    from: "Arrived",
    to: "Delivered",
    text: "Buyer confirmed receipt",
  },
};
export function transition(
  batch: Batch,
  action: Action,
  role: Role,
  received?: number,
): Batch {
  if (action === "delay" || action === "reroute") {
    if (
      role !== "operator" ||
      batch.status !== "In transit" ||
      batch.delayed === (action === "delay")
    )
      throw new Error("This action is not available for this shipment.");
    return {
      ...batch,
      delayed: action === "delay",
      events: [
        ...batch.events,
        {
          text:
            action === "delay"
              ? "Demo road disruption reported. Operator review needed."
              : "Operator approved demo bypass. Driver notified in timeline.",
          time: now(),
        },
      ],
    };
  }
  const rule = transitions[action];
  if (role !== rule.role || batch.status !== rule.from)
    throw new Error(
      "This action is not available for this role or shipment stage.",
    );
  if (action === "arrive" && batch.delayed)
    throw new Error("Resolve the reported disruption before marking arrival.");
  if (
    action === "receive" &&
    (!Number.isFinite(received) || received! <= 0 || received! > batch.quantity)
  )
    throw new Error(
      "Accepted weight must be greater than zero and no more than the dispatched weight.",
    );
  return {
    ...batch,
    status: rule.to,
    received: action === "receive" ? received : batch.received,
    events: [
      ...batch.events,
      {
        text:
          action === "receive"
            ? `${weight(received!)} kg accepted by buyer${received! < batch.quantity ? ". Quantity difference recorded for review." : "."}`
            : rule.text,
        time: now(),
      },
    ],
  };
}
export function planShipment(batch: Batch, destination: string): Batch {
  if (batch.status !== "Ready to plan")
    throw new Error("This harvest already has a shipment plan.");
  const option = marketOptions(batch).find((m) => m.name === destination);
  if (!option) throw new Error("Choose a valid market.");
  return {
    ...batch,
    destination,
    freight: option.freight,
    status: "Awaiting driver",
    events: [
      ...batch.events,
      {
        text: `${destination} selected. Transport requested for ${money(option.freight)}.`,
        time: now(),
      },
    ],
  };
}
