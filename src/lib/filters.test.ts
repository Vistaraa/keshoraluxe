import { describe, expect, it } from "vitest";
import { hrefWith, parseFilters } from "./filters";

describe("parseFilters", () => {
  it("parses extended jewellery facets and drops malformed entries", () => {
    const f = parseFilters({
      ready: "1",
      colour: "yellow,ROSE,invalid",
      stone: "kundan,polki,fake",
      gender: "men,unisex",
      weight: "5to15",
      purity: "K22,K18,NOPE",
      min: "25000",
      max: "150000",
      sort: "price-asc",
    });

    expect(f.ready).toBe(true);
    expect(f.colour).toEqual(["YELLOW", "ROSE"]);
    expect(f.stone).toEqual(["KUNDAN", "POLKI"]);
    expect(f.gender).toEqual(["MEN", "UNISEX"]);
    expect(f.weight).toBe("5to15");
    expect(f.purity).toEqual(["K22", "K18"]);
    expect(f.min).toBe(25000);
    expect(f.max).toBe(150000);
    expect(f.sort).toBe("price-asc");
  });

  it("ignores invalid weight and ready values", () => {
    const f = parseFilters({ ready: "no", weight: "100to200", sort: "bogus" });
    expect(f.ready).toBeUndefined();
    expect(f.weight).toBeUndefined();
    expect(f.sort).toBeUndefined();
  });
});

describe("hrefWith", () => {
  it("updates params cleanly and resets page", () => {
    expect(hrefWith("/shop", { ready: "1", page: "3" }, { colour: "YELLOW" })).toBe("/shop?ready=1&colour=YELLOW");
    expect(hrefWith("/shop", { ready: "1" }, { ready: null })).toBe("/shop");
  });
});
