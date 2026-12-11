import { siteConfig } from "@/config/site";
// Publish only the identity, contact details and service area already visible on the site.
// Rates, reviews, opening hours and availability remain unconfirmed and are omitted.
export function createTaxiServiceSchema() {
  const url = new URL("/", siteConfig.url).toString();
  return {
    "@context": "https://schema.org",
    "@type": "TaxiService",
    "@id": `${url}#taxi-service`,
    name: siteConfig.businessName,
    url,
    areaServed: siteConfig.serviceArea,
    provider: {
      "@type": "Organization",
      "@id": `${url}#organization`,
      name: siteConfig.businessName,
      url,
      address: siteConfig.address,
      ...(siteConfig.phone ? { telephone: siteConfig.phone } : {}),
    },
  };
}
