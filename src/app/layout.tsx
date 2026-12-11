import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { MobileConversionBar } from "@/components/layout/mobile-conversion-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WhatsAppAction } from "@/components/layout/whatsapp-action";
import { Analytics } from "@/components/seo/analytics";
import { allowIndexing, googleSiteVerification, seo } from "@/config/seo";
import { siteConfig } from "@/config/site";
import { createMetadata } from "@/lib/metadata";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  ...createMetadata({ title: seo.title, description: seo.description, path: "/" }),
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.businessName,
  title: { default: seo.title, template: `%s | ${siteConfig.shortName}` },
  keywords: seo.keywords,
  category: "travel",
  creator: siteConfig.businessName,
  publisher: siteConfig.businessName,
  formatDetection: { telephone: false, address: false, email: false },
  robots: allowIndexing
    ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } }
    : { index: false, follow: false },
  ...(googleSiteVerification ? { verification: { google: googleSiteVerification } } : {}),
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#071a2e" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN" className={manrope.variable}><body className="font-sans antialiased">
    <a href="#main-content" className="fixed left-4 top-3 z-[100] -translate-y-20 rounded-lg bg-white px-4 py-3 font-bold text-navy-950 shadow-lg transition-transform focus:translate-y-0">Skip to content</a>
    <SiteHeader />{children}<SiteFooter /><WhatsAppAction /><MobileConversionBar />
    <Analytics />
  </body></html>;
}
