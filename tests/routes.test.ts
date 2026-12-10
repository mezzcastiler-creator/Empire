import { describe, expect, it } from "vitest";
import { pathFor, routeFromLocation, safeView } from "../src/lib/routes";

describe("page addresses", () => {
  it("gives each main screen its own address", () => {
    expect(pathFor("landing")).toBe("/");
    expect(pathFor("academy")).toBe("/academy");
    expect(pathFor("mictest")).toBe("/mic-test");
    expect(pathFor("legal", "terms")).toBe("/terms");
    expect(pathFor("hub")).toBe("/interview");
  });

  it("opens the right screen from an address, including after a trailing slash", () => {
    expect(routeFromLocation("/academy")).toEqual({ view: "academy" });
    expect(routeFromLocation("/plans/")).toEqual({ view: "plans" });
    expect(routeFromLocation("/refunds")).toEqual({ view: "legal", legal: "refunds" });
    expect(routeFromLocation("/", "?setup-check")).toEqual({ view: "setup-check" });
    expect(routeFromLocation("/admin")).toEqual({ view: "admin" });
    expect(pathFor("admin")).toBe("/admin");
    expect(routeFromLocation("/", "?payment=success")).toEqual({ view: "landing" });
    // An address that is not a page shows "Page not found" (the server answers it with 404).
    expect(routeFromLocation("/nope")).toEqual({ view: "notfound" });
    expect(routeFromLocation("/academy/lesson-1")).toEqual({ view: "notfound" });
    expect(routeFromLocation("/index.html")).toEqual({ view: "landing" });
  });

  it("never reopens a screen whose resume data is gone", () => {
    // The resume is kept in memory only, so after a reload /interview starts the setup again.
    expect(routeFromLocation("/interview")).toEqual({ view: "resume" });
    expect(safeView("hub", false)).toBe("resume");
    expect(safeView("live", false)).toBe("resume");
    expect(safeView("hub", true)).toBe("hub");
    expect(safeView("extracting", true)).toBe("review");
    expect(safeView("academy", false)).toBe("academy");
  });

  it("round-trips every address it hands out", () => {
    for (const view of ["landing", "academy", "tools", "coach", "plans", "mictest", "demo", "resume"]) {
      expect(routeFromLocation(pathFor(view)).view).toBe(view);
    }
    for (const legal of ["privacy", "terms", "refunds"] as const) {
      expect(routeFromLocation(pathFor("legal", legal))).toEqual({ view: "legal", legal });
    }
  });
});
