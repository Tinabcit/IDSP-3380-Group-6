import { describe, expect, it } from "vitest";

import { nextHeaderVisible } from "./header-visibility";

describe("nextHeaderVisible", () => {
  it("always shows the header near the top of the page", () => {
    expect(nextHeaderVisible({ lastY: 200, y: 40, visible: false })).toBe(true);
  });

  it("hides the header when scrolling down", () => {
    expect(nextHeaderVisible({ lastY: 300, y: 340, visible: true })).toBe(false);
  });

  it("shows the header when scrolling up", () => {
    expect(nextHeaderVisible({ lastY: 600, y: 560, visible: false })).toBe(true);
  });

  it("ignores tiny scroll jitters", () => {
    expect(nextHeaderVisible({ lastY: 500, y: 503, visible: true })).toBe(true);
    expect(nextHeaderVisible({ lastY: 500, y: 497, visible: false })).toBe(false);
  });
});
