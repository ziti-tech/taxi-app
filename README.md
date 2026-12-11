# namma oneway drop taxi

A single-page taxi booking website for Villupuram and outstation travel across Tamil Nadu, built with Next.js and React.

The homepage contains trip booking, popular routes, vehicle choices and contact details. Navigation scrolls to sections on the same page, and the booking steps stay within the homepage.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The main page is `src/app/page.tsx`; business identity and contact details are in `src/config/site.ts`.

## Configuration

The default site origin is `https://www.nammaonewaydroptaxi.com`. Set `NEXT_PUBLIC_SITE_URL` in the deployment environment when using a different canonical origin.

Fares are charged per km, plus a ₹400 driver bata per trip, with a minimum of 130 km for one way drops and 250 km for round trips (both ways together). Rates, bata and minimums by vehicle and trip type live in `src/config/tariff.ts`; change them there and every price on the site and in the WhatsApp enquiry follows. Approximate route distances for the on-screen estimate are in `src/data/development-locations.ts`. Routes not in that table show the per-km rate and the operator confirms the distance. Booking requests are handed to WhatsApp for the customer to send. Phone and WhatsApp links use the contact details in `src/config/site.ts`.

| Vehicle | One way drop | Round trip |
| --- | --- | --- |
| Sedan | ₹15/km | ₹14/km |
| SUV | ₹20/km | ₹19/km |
| Innova Crysta | ₹22/km | ₹20/km |

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## SEO

- Homepage title, description and keywords: `src/config/seo.ts`. Canonical URL, Open Graph and Twitter cards: `src/app/layout.tsx` and `src/lib/metadata.ts`.
- Share image: `src/app/opengraph-image.png` (1200×630) and its alt text in `opengraph-image.alt.txt`. Icons: `src/app/icon.svg`, `src/app/apple-icon.png`, `public/icons/`.
- `robots.txt`, `sitemap.xml` and `manifest.webmanifest` are generated from `src/app/robots.ts`, `sitemap.ts` and `manifest.ts`.
- Structured data (WebSite, LocalBusiness, TaxiService with per-km offers): `src/lib/structured-data.ts`.
- Environment variables (see `.env.example`): `NEXT_PUBLIC_SITE_URL` (the live domain, used for every absolute URL), `NEXT_PUBLIC_NOINDEX=true` for staging, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` for Search Console, `NEXT_PUBLIC_GA_ID` for Google Analytics 4.
