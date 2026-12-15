import { afterEach, expect, it, vi } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { App } from "../../src/app/App.tsx";
import { Metadata } from "../../src/app/Metadata.tsx";
import { site } from "../../src/config/site.ts";
afterEach(cleanup);
it("presents a readable scripted call with a source FAQ", () => {
  render(<App />);
  const sample = within(
    screen.getByRole("article", { name: "Sample transcript" }),
  );
  expect(sample.getAllByRole("listitem")).toHaveLength(3);
  expect(sample.getByText(/Kya delivery/).lang).toBe("hi-Latn");
  expect(sample.getByText(/Delivery includes assembly/)).toBeTruthy();
  expect(
    screen
      .getAllByRole("link", { name: "See the sample call" })
      .map((a) => a.getAttribute("href")),
  ).toEqual(["#sample", "#sample"]);
});
it("renders the title and social description at build time", () => {
  const head = new DOMParser().parseFromString(
    renderToStaticMarkup(<Metadata />),
    "text/html",
  );
  expect(head.title).toBe(site.title);
  expect(
    head
      .querySelector('meta[property="og:description"]')
      ?.getAttribute("content"),
  ).toBe(site.description);
  expect(head.querySelector("link[rel=canonical]")).toBeNull();
});
it("switches both actions and canonical metadata for an approved pilot", async () => {
  vi.resetModules();
  vi.doMock("../../src/config/site.ts", () => ({
    site: {
      ...site,
      pilotUrl: "https://example.org/form",
      publicOrigin: "https://example.org",
    },
  }));
  try {
    const { LandingPage } =
      await import("../../src/features/landing/LandingPage.tsx");
    const { Metadata: ConfiguredMetadata } =
      await import("../../src/app/Metadata.tsx");
    render(<LandingPage />);
    const links = screen.getAllByRole("link", { name: "Request pilot access" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "https://example.org/form",
      "https://example.org/form",
    ]);
    expect(renderToStaticMarkup(<ConfiguredMetadata />)).toContain(
      'rel="canonical" href="https://example.org/"',
    );
  } finally {
    vi.doUnmock("../../src/config/site.ts");
  }
});
