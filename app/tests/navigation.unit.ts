import { describe, expect, it } from "vitest";
import { pageFromHash } from "../src/state/navigation";

describe("application routes", () => {
  it("recognizes all three shareable locations", () => {
    expect(["#terrarium", "#collection", "#report"].map(pageFromHash)).toEqual(["terrarium", "collection", "report"]);
  });
  it("falls back to the terrarium for empty or unknown locations", () => {
    expect(pageFromHash("")).toBe("terrarium");
    expect(pageFromHash("#not-a-page")).toBe("terrarium");
  });
});
