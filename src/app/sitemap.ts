import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

/** The site is a single page; sections such as #routes and #fleet are part of it, not separate URLs. */
export default function sitemap(): MetadataRoute.Sitemap {
  const home = new URL("/", siteConfig.url).toString();
  return [{
    url: home,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 1,
    images: [new URL("/opengraph-image.png", siteConfig.url).toString(), new URL("/brand/logo.webp", siteConfig.url).toString()],
  }];
}
