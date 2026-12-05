import type { OrderStatus } from "@prisma/client";

/** Customer-safe view of an order's progress (used by /track and the order page). */
export interface TrackingView {
  number: string;
  status: OrderStatus;
  createdAt: string;
  events: { status: OrderStatus | null; message: string | null; at: string }[];
  shipment: { courier: string | null; awb: string | null; trackingUrl: string | null } | null;
}

export function toTrackingView(order: {
  number: string;
  status: OrderStatus;
  createdAt: Date;
  events: { status: OrderStatus | null; message: string | null; actor: string | null; createdAt: Date }[];
  shipment: { courier: string | null; awb: string | null; trackingUrl: string | null } | null;
}): TrackingView {
  return {
    number: order.number,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    // Staff notes stay internal: only status steps reach the customer.
    events: order.events.filter((e) => e.status).map((e) => ({ status: e.status, message: e.status === "SHIPPED" ? e.message : null, at: e.createdAt.toISOString() })),
    shipment: order.shipment ? { courier: order.shipment.courier, awb: order.shipment.awb, trackingUrl: order.shipment.trackingUrl } : null,
  };
}
