import { describe, expect, it } from "vitest";
import { validateLinks } from "../../src/config/links.ts";
describe("reviewed destinations", () => {
  const defaults = { publicOrigin: "", pilotUrl: "" };
  it("accepts the unconfigured preview", () => {
    expect(validateLinks(defaults)).toEqual(defaults);
  });
  it("permits an HTTPS pilot form with a path", () => {
    const links = {
      publicOrigin: "https://example.org",
      pilotUrl: "https://example.org/form?ref=website",
    };
    expect(validateLinks(links)).toEqual(links);
  });
  it.each([
    "javascript:alert(1)",
    "//example.org",
    "http://example.org",
    "https://user:pass@example.org",
    "/relative",
    " https://example.org",
  ])("rejects invalid pilot URL %s", (pilotUrl) => {
    expect(() => validateLinks({ ...defaults, pilotUrl })).toThrow();
  });
  it.each([
    "https://example.org/",
    "https://example.org/path",
    "https://example.org?x",
  ])("rejects non-origin %s", (publicOrigin) => {
    expect(() => validateLinks({ ...defaults, publicOrigin })).toThrow();
  });
});
