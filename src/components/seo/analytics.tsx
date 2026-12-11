import Script from "next/script";
import { googleAnalyticsId } from "@/config/seo";

/** Google Analytics 4. Loads only when NEXT_PUBLIC_GA_ID (e.g. G-XXXXXXX) is set, after the page is interactive. */
export function Analytics() {
  if (!googleAnalyticsId) return null;
  return <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`} strategy="afterInteractive" />
    <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${googleAnalyticsId}');`}</Script>
  </>;
}
