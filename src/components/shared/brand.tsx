import Image from "next/image";
import { siteConfig } from "@/config/site";
import { SectionLink } from "@/components/layout/section-link";

/** The business logo. Its artwork has a white background, so it always sits on white. */
export function Brand({ variant = "header" }: { variant?: "header" | "footer" }) {
  const footer = variant === "footer";
  return <SectionLink href="/#home" className={`inline-flex shrink-0 items-center rounded-xl ${footer ? "bg-white p-2.5" : ""}`}>
    <Image
      src="/brand/logo.webp"
      alt={`${siteConfig.businessName} home`}
      width={800}
      height={486}
      loading={footer ? "lazy" : "eager"}
      sizes={footer ? "158px" : "(min-width: 1280px) 106px, 92px"}
      className={footer ? "h-24 w-auto" : "h-12 w-auto min-[360px]:h-14 xl:h-16"}
    />
  </SectionLink>;
}
