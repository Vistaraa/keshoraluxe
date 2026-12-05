import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ db: {} }));
vi.mock("./settings", () => ({ getStoreSettings: async () => ({}) }));

const { buildCustomerMessage, emailHtml } = await import("./notify");

describe("customer messages", () => {
  it("fills in order details in English", () => {
    const m = buildCustomerMessage("orderShipped", { name: "Riddhi", number: "KL1", courier: "BlueDart", awb: "123" }, "en");
    expect(m.subject).toBe("Your order KL1 is on its way");
    expect(m.lines[0]).toBe("Namaste Riddhi,");
    expect(m.lines.join(" ")).toContain("BlueDart");
    expect(m.lines.join(" ")).toContain("123");
  });

  it("speaks the customer's language", () => {
    expect(buildCustomerMessage("orderConfirmed", { name: "Hetal", number: "KL2", total: "₹1" }, "gu").subject).toContain("પુષ્ટિ");
    expect(buildCustomerMessage("orderConfirmed", { name: "Ananya", number: "KL2", total: "₹1" }, "hi").subject).toContain("पुष्ट");
  });

  it("falls back to English for unknown languages and missing names", () => {
    const m = buildCustomerMessage("enquiryReceived", { name: "" }, "fr");
    expect(m.locale).toBe("en");
    expect(m.lines[0]).toBe("Namaste there,");
  });

  it("builds every event in every language without missing text", () => {
    const events = ["orderConfirmed", "orderShipped", "orderDelivered", "orderCancelled", "returnRequested", "returnApproved", "returnRejected", "refunded", "appointmentBooked", "enquiryReceived"] as const;
    const data = { name: "A", number: "KL1", total: "₹1", courier: "C", awb: "1", statusText: "x", date: "1 Jan", time: "11:00", mode: "visit" };
    for (const e of events)
      for (const l of ["en", "gu", "hi"]) {
        const m = buildCustomerMessage(e, data, l);
        expect(m.subject).not.toMatch(/Notify\.|\{/);
        expect(m.lines.join("")).not.toMatch(/Notify\.|\{/);
      }
  });

  it("escapes HTML in emails", () => {
    const html = emailHtml({ title: "<b>x</b>", lines: ['Tom & "Jerry"'], footer: "f" });
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(html).toContain("Tom &amp; &quot;Jerry&quot;");
  });
});
