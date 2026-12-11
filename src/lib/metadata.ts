import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

/** Per-page title, description, canonical URL and social cards. The share image comes from app/opengraph-image.png. */
export function createMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  const canonical = new URL(path, siteConfig.url);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: siteConfig.businessName, locale: "en_IN", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}
