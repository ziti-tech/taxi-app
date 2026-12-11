import { afterEach, describe, expect, it, vi } from "vitest";

async function load() { vi.resetModules(); return (await import("./robots")).default(); }

describe("robots.txt", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("lets search engines crawl production and points to the sitemap", async () => {
    vi.stubEnv("NEXT_PUBLIC_NOINDEX", ""); vi.stubEnv("VERCEL_ENV", "production");
    expect(await load()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: "https://www.nammaonewaydroptaxi.com/sitemap.xml" });
  });
  it.each([["NEXT_PUBLIC_NOINDEX", "true"], ["VERCEL_ENV", "preview"]])("blocks crawling when %s=%s", async (key, value) => {
    vi.stubEnv(key, value);
    expect(await load()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });
});
