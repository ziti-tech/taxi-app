import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { createTaxiServiceSchema } from "@/lib/structured-data";
import { JsonLd } from "./json-ld";

describe("JSON-LD output", () => {
  it("cannot close the JSON-LD script when content contains HTML", () => {
    const data = { name: "</script><script>alert('test')</script>", description: "A < B & C" };
    const html = renderToStaticMarkup(JsonLd({ data }));
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    const payload = html.match(/<script[^>]*>([\s\S]*)<\/script>/)?.[1];
    expect(payload).toBeDefined();
    expect(JSON.parse(payload!)).toEqual(data);
  });

  it("describes the business, its service area and the published per-km rates, without ratings or hours", () => {
    const schema = createTaxiServiceSchema();
    const byType = Object.fromEntries(schema["@graph"].map((node) => [node["@type"], node as Record<string, unknown>]));
    expect(Object.keys(byType).sort()).toEqual(["LocalBusiness", "TaxiService", "WebSite"]);
    const business = byType.LocalBusiness;
    expect(business).toMatchObject({ name: siteConfig.businessName, telephone: siteConfig.phone, priceRange: "₹14–₹22 per km", address: { addressLocality: "Villupuram", addressCountry: "IN" } });
    expect(business).not.toHaveProperty("aggregateRating");
    expect(business).not.toHaveProperty("openingHours");
    expect(byType.TaxiService.provider).toEqual({ "@id": business["@id"] });
    const offers = (byType.TaxiService.hasOfferCatalog as { itemListElement: { name: string; priceSpecification: { price: number; unitCode: string } }[] }).itemListElement;
    expect(offers).toHaveLength(6);
    expect(offers.find((offer) => offer.name === "Sedan one way drop")?.priceSpecification).toMatchObject({ price: 15, unitCode: "KMT" });
    expect(JSON.stringify(schema)).not.toMatch(/aggregateRating|review/i);
  });
});
