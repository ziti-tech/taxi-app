import { siteConfig } from "@/config/site";

/** Search and social copy for the homepage. Keep the title under ~60 characters and the description under ~160. */
export const seo = {
  title: `Villupuram Drop Taxi from ₹15/km | ${siteConfig.businessName}`,
  description: "Book a one way drop taxi or round trip cab from Villupuram. Sedan ₹15/km, SUV ₹20/km, Innova Crysta ₹22/km. Chennai, Pondicherry, Trichy, Madurai, Bangalore.",
  keywords: [
    "Villupuram drop taxi", "one way taxi Villupuram", "Villupuram taxi service", "round trip taxi Villupuram", "outstation cab Villupuram",
    "Villupuram to Chennai taxi", "Villupuram to Pondicherry taxi", "Villupuram to Chennai airport taxi", "Villupuram to Bangalore taxi",
    "Villupuram to Trichy taxi", "Villupuram to Madurai taxi", "Innova Crysta taxi Villupuram", "drop taxi Tamil Nadu",
  ],
};

/**
 * Search engines may index this deployment only when it is the production site.
 * Set NEXT_PUBLIC_NOINDEX=true on staging or preview deployments; Vercel previews are blocked automatically.
 */
export const allowIndexing = process.env.NEXT_PUBLIC_NOINDEX !== "true" && process.env.VERCEL_ENV !== "preview";

/** Optional IDs, set as environment variables when the accounts exist. */
export const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined;
const analyticsId = process.env.NEXT_PUBLIC_GA_ID?.trim() || "G-33GCJFV7JC";
/** Google Analytics 4 runs only on the live Vercel production site, so local and preview visits are not counted. */
export const googleAnalyticsId = process.env.VERCEL_ENV === "production" && /^G-[A-Z0-9]+$/.test(analyticsId) ? analyticsId : undefined;
