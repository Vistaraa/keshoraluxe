import { beforeAll, describe, expect, it } from "vitest";
import { signCustomer, signSession, verifyCustomer, verifySession } from "./session";
import { maskPhone } from "@/lib/shop/phone";

describe("customer & admin JWT sessions", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef";
  });

  it("signs and verifies customer token with matching version", async () => {
    const token = await signCustomer("user_123", 3);
    const verified = await verifyCustomer(token);
    expect(verified).toEqual({ id: "user_123", ver: 3 });
  });

  it("defaults omitted version to 0 for backward compatibility", async () => {
    const token = await signCustomer("user_legacy");
    expect(await verifyCustomer(token)).toEqual({ id: "user_legacy", ver: 0 });
  });

  it("isolates admin and customer token audiences strictly", async () => {
    const customerToken = await signCustomer("user_abc", 1);
    const adminToken = await signSession({ sub: "admin_xyz", role: "OWNER", name: "Owner", ver: 0 });

    expect(await verifySession(customerToken)).toBeNull();
    expect(await verifyCustomer(adminToken)).toBeNull();
  });

  it("rejects malformed or missing tokens", async () => {
    expect(await verifyCustomer(undefined)).toBeNull();
    expect(await verifyCustomer("invalid.jwt.token")).toBeNull();
  });

  it("masks customer mobile numbers leaving only the last 4 digits", () => {
    expect(maskPhone("+919876543210")).toBe("••••••3210");
  });
});
