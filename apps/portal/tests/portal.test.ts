import { describe, expect, it } from "vitest";
import { getInitiatives } from "../src/data/initiatives";

describe("Nepal in Motion umbrella portal", () => {
  it("lists all 6 initiatives under nepalinmotion.com", () => {
    const list = getInitiatives();
    expect(list.map((i) => i.slug)).toEqual([
      "invites",
      "walks",
      "makes",
      "competes",
      "invests",
      "innovates"
    ]);
    expect(list.filter((i) => i.status === "live")).toHaveLength(6);
    expect(list.filter((i) => i.status === "upcoming")).toHaveLength(0);
  });
});
