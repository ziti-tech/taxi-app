import { driverBata, minimumKm, tariff } from "@/config/tariff";
import { seo } from "@/config/seo";
import { siteConfig } from "@/config/site";
import { bookingVehicles } from "@/data/booking-vehicles";
import { routes } from "@/data/content";

// Publishes only facts shown on the page: identity, contact, service area and the published per-km rates.
// Reviews, ratings and opening hours are not confirmed, so they are left out.
export function createTaxiServiceSchema() {
  const home = new URL("/", siteConfig.url).toString();
  const business = `${home}#business`;
  const logo = new URL("/brand/logo.webp", siteConfig.url).toString();
  const image = new URL("/opengraph-image.png", siteConfig.url).toString();
  const rates = Object.values(tariff).flatMap((byTrip) => Object.values(byTrip));
  const areaServed = ["Villupuram", ...routes].map((name) => ({ "@type": "Place", name }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${home}#website`, url: home, name: siteConfig.businessName, inLanguage: "en-IN", publisher: { "@id": business } },
      {
        "@type": "LocalBusiness",
        "@id": business,
        name: siteConfig.businessName,
        description: seo.description,
        url: home,
        logo,
        image,
        telephone: siteConfig.phone,
        priceRange: `₹${Math.min(...rates)}–₹${Math.max(...rates)} per km`,
        currenciesAccepted: "INR",
        address: { "@type": "PostalAddress", addressLocality: "Villupuram", addressRegion: "Tamil Nadu", addressCountry: "IN" },
        areaServed,
        contactPoint: { "@type": "ContactPoint", telephone: siteConfig.phone, contactType: "customer service", areaServed: "IN" },
      },
      {
        "@type": "TaxiService",
        "@id": `${home}#taxi-service`,
        name: `${siteConfig.businessName} – one way drop and round trip taxi`,
        serviceType: "One way drop taxi and round trip taxi",
        url: home,
        provider: { "@id": business },
        areaServed,
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Per-km taxi fares",
          itemListElement: bookingVehicles.flatMap((vehicle) => (["one-way", "round-trip"] as const).map((trip) => ({
            "@type": "Offer",
            name: `${vehicle.name} ${trip === "one-way" ? "one way drop" : "round trip"}`,
            description: `₹${tariff[vehicle.id][trip]}/km, minimum ${minimumKm[trip]} km, plus ₹${driverBata} driver bata. Toll, parking and permit extra.`,
            priceSpecification: { "@type": "UnitPriceSpecification", price: tariff[vehicle.id][trip], priceCurrency: "INR", unitCode: "KMT", unitText: "km" },
          }))),
        },
      },
    ],
  };
}
