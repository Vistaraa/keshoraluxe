import { describe, expect, it } from "vitest";
import { jsonNoStore, pickLocale } from "./api-http";

describe("api-http helpers", () => {
  it("picks supported locales and falls back to default", () => {
    expect(pickLocale("en")).toBe("en");
    expect(pickLocale("gu")).toBe("gu");
    expect(pickLocale("hi")).toBe("hi");
    expect(pickLocale("fr")).toBe("en");
    expect(pickLocale(null)).toBe("en");
  });

  it("sets Cache-Control: no-store and status cleanly", async () => {
    const res = jsonNoStore({ ok: true }, 201);
    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ ok: true });
  });
});
