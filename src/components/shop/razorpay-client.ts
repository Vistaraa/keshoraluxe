"use client";

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayOptions = Record<string, unknown> & { handler: (r: RazorpayResponse) => void };

declare global {
  interface Window {
    Razorpay?: new (o: RazorpayOptions) => { open: () => void };
  }
}

function load(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** Opens Razorpay Checkout. Resolves false if the script couldn't load. */
export async function openRazorpay(opts: {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  orderNumber: string;
  prefill: { contact?: string; name?: string; email?: string };
  onPaid: (r: RazorpayResponse) => void;
  onDismiss: () => void;
}) {
  if (!(await load()) || !window.Razorpay) return false;
  new window.Razorpay({
    key: opts.keyId,
    order_id: opts.razorpayOrderId,
    amount: opts.amount,
    currency: "INR",
    name: "Keshora Luxe",
    description: `Order ${opts.orderNumber}`,
    prefill: opts.prefill,
    theme: { color: "#5B0E1A" },
    handler: opts.onPaid,
    modal: { ondismiss: opts.onDismiss },
  }).open();
  return true;
}
