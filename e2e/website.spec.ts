import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const widths = [320, 375, 430, 768, 1024, 1440, 1920];
const brand = "namma oneway drop taxi";
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function futureDate(days = 3) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 86_400_000));
}
function tripQuery(extra: Record<string, string> = {}) {
  return new URLSearchParams({ tripType: "one-way", pickup: "Villupuram", drop: "Chennai", date: futureDate(), time: "08:30", ...extra }).toString();
}
async function fillContact(page: Page) {
  const widget = page.locator("#book");
  await widget.getByLabel("Mobile number", { exact: true }).fill("9876543210");
  await widget.getByLabel("Full name", { exact: true }).fill("Audit Test Passenger");
}
async function openEstimate(page: Page, extra: Record<string, string> = {}) {
  await page.goto(`/?${tripQuery(extra)}#book`);
  const widget = page.locator("#book");
  await expect(widget.getByLabel("Drop location", { exact: true })).toHaveValue(extra.drop ?? "Chennai");
  await fillContact(page);
  await widget.getByRole("button", { name: "Get Estimate", exact: true }).click();
  await expect(page.locator("#booking-details").getByRole("heading", { name: "Choose your cab", exact: true })).toBeVisible();
}
const cab = (page: Page, name: string) => page.locator("#booking-details article").filter({ has: page.getByRole("heading", { name, exact: true }) });
// Map services are blocked by default so tests use the built-in distance table and never depend on outside servers.
test.beforeEach(async ({ page }) => {
  await page.route(/photon\.komoot\.io|router\.project-osrm\.org/, (route) => route.abort());
});

async function noAxeViolations(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe("homepage responsiveness", () => {
  for (const width of widths) {
    test(`homepage fits ${width}px and exposes usable navigation`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      const response = await page.goto("/");
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(new RegExp(brand));
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const brandBox = await page.locator("header img").boundingBox();
      const callBox = await page.locator('header a[href^="tel:"]').boundingBox();
      expect(brandBox!.x + brandBox!.width).toBeLessThanOrEqual(callBox!.x);
      for (const removed of ["Ways to travel", "Airport transfers", "How it works", "Customer stories", "Helpful answers", "Before you book"]) {
        await expect(page.getByText(removed, { exact: true })).toHaveCount(0);
      }
      if (width < 1280) await expect(page.getByRole("button", { name: "Open menu", exact: true })).toBeVisible();
      else await expect(page.getByRole("navigation", { name: "Primary navigation", exact: true })).toBeVisible();
    });
  }
});

test("mobile navigation traps focus, closes on Escape/resize and preserves the current trip", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto(`/?${tripQuery()}#book`);
  const trigger = page.getByRole("button", { name: "Open menu", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Navigation menu", exact: true });
  await expect(dialog).toBeVisible();
  for (let index = 0; index < 10; index++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("navigation", { name: "Mobile navigation", exact: true }).getByRole("link", { name: "Tariff", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(new URL(page.url()).searchParams.get("drop")).toBe("Chennai");
  await expect(page.locator("#book").getByLabel("Drop location", { exact: true })).toHaveValue("Chennai");
  await trigger.click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(dialog).not.toBeVisible();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
});

test("route/fleet selection and booking stay in one document and hand off to WhatsApp without sending", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.open = (url?: string | URL) => { (window as Window & { auditHandoff?: string }).auditHandoff = String(url); return null; };
  });
  await page.goto(`/?${tripQuery()}`);
  // The form fills from the link only once the page is interactive; clicking earlier would just scroll.
  await expect(page.locator("#book").getByLabel("Drop location", { exact: true })).toHaveValue("Chennai");
  await page.locator("#routes article").first().getByRole("link", { name: "Check fare", exact: true }).click();
  await page.getByRole("link", { name: "Select Innova Crysta", exact: true }).click();
  const widget = page.locator("#book");
  await expect(widget.getByLabel("Drop location", { exact: true })).toHaveValue("Chennai");
  await fillContact(page);
  await widget.getByRole("button", { name: "Get Estimate", exact: true }).click();
  const flow = page.locator("#booking-details");
  await expect(cab(page, "Innova Crysta").getByText("Your pick")).toBeVisible();
  await expect(cab(page, "Innova Crysta").getByText("₹4,030")).toBeVisible();
  await noAxeViolations(page);
  await cab(page, "Innova Crysta").getByRole("button", { name: "Book Innova Crysta", exact: true }).click();
  await expect(flow.getByRole("heading", { name: "Your WhatsApp enquiry is ready", exact: true })).toBeVisible();
  const href = await flow.getByRole("link", { name: "Open WhatsApp to send enquiry", exact: true }).getAttribute("href");
  const handoff = new URL(href!);
  expect(handoff.origin).toBe("https://wa.me");
  expect(handoff.pathname).toBe("/917204994218");
  const text = handoff.searchParams.get("text")!;
  expect(text).toContain("Name: Audit Test Passenger");
  expect(text).toContain("Mobile: +919876543210");
  expect(text).toContain("Vehicle: Innova Crysta");
  expect(text).toContain("Fare: ₹4,030 estimated (approx. 165 km × ₹22/km = ₹3,630 + driver bata ₹400)");
  expect(text).toContain("Toll, parking and permit charges are extra.");
  expect(await page.evaluate(() => (window as Window & { auditHandoff?: string }).auditHandoff)).toBe(href);
  await expect(flow.getByText(/enquiry has not been sent by this website/)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
  expect(await page.evaluate(() => performance.getEntriesByType("navigation").length)).toBe(1);
  expect(errors).toEqual([]);
  await noAxeViolations(page);
});

test("editing a trip keeps the form values and a reload restores the trip but not contact details", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openEstimate(page);
  await page.locator("#booking-details").getByRole("button", { name: "Edit trip", exact: true }).click();
  const widget = page.locator("#book");
  await expect(widget.getByLabel("Full name", { exact: true })).toHaveValue("Audit Test Passenger");
  await widget.getByLabel("Drop location", { exact: true }).fill("Madurai");
  await widget.getByRole("button", { name: "Get Estimate", exact: true }).click();
  await expect(cab(page, "Sedan").getByText("₹4,780")).toBeVisible();
  await page.evaluate(() => window.history.replaceState(null, "", "/"));
  await page.reload();
  await expect(widget.getByLabel("Drop location", { exact: true })).toHaveValue("Madurai");
  await expect(widget.getByLabel("Full name", { exact: true })).toHaveValue("");
});

test("tariff cards and the estimate show per-km rates plus driver bata for one way and round trips", async ({ page }) => {
  await page.goto("/");
  const fleet = page.locator("#fleet");
  await expect(fleet.getByText("₹400 driver bata per trip", { exact: false })).toBeVisible();
  for (const [name, oneWay, roundTrip] of [["Sedan", "₹15/km", "₹14/km"], ["SUV", "₹20/km", "₹19/km"], ["Innova Crysta", "₹22/km", "₹20/km"]]) {
    const card = fleet.locator("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(card.locator("dd").nth(0)).toHaveText(oneWay);
    await expect(card.locator("dd").nth(1)).toHaveText(roundTrip);
    await expect(card.getByText("+ ₹400 driver bata")).toBeVisible();
  }
  await openEstimate(page);
  const flow = page.locator("#booking-details");
  await expect(flow.getByText("Approx. 165 km", { exact: true })).toBeVisible();
  await expect(cab(page, "Sedan").getByText("₹2,875")).toBeVisible();
  await expect(cab(page, "Sedan").getByText("165 km × ₹15/km = ₹2,475")).toBeVisible();
  await expect(cab(page, "SUV").getByText("₹3,700")).toBeVisible();
  await flow.getByRole("button", { name: "Edit trip", exact: true }).click();
  const widget = page.locator("#book");
  await widget.locator("label").filter({ hasText: "Round Trip" }).click();
  await widget.locator('[data-picker-label="Return date"]').click();
  await page.getByRole("dialog", { name: "Choose return date" }).getByLabel("Next month", { exact: true }).click();
  await page.getByRole("dialog", { name: "Choose return date" }).locator("button[data-date]:not(:disabled)").nth(10).click();
  await widget.locator('[data-picker-label="Return time"]').click();
  await page.getByRole("dialog", { name: "Choose return time" }).getByRole("button", { name: /^6:00\s*pm$/i }).click();
  await widget.getByRole("button", { name: "Get Estimate", exact: true }).click();
  await expect(flow.getByText("Approx. 330 km (both ways)", { exact: true })).toBeVisible();
  await expect(cab(page, "SUV").getByText("₹6,670")).toBeVisible();
});

test("OpenStreetMap suggestions fill the drop location and live road distance prices the trip", async ({ page }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
  const searches: string[] = [];
  await page.route(/photon\.komoot\.io\/api/, async (route) => {
    searches.push(new URL(route.request().url()).searchParams.get("q") ?? "");
    await route.fulfill({ json: { features: [{ geometry: { coordinates: [78.1, 11.66] }, properties: { name: "Salem Junction", city: "Salem", state: "Tamil Nadu", countrycode: "IN", osm_type: "N", osm_id: "3" } }] } });
  });
  await page.route(/router\.project-osrm\.org/, (route) => route.fulfill({ json: { code: "Ok", routes: [{ distance: 211_640 }] } }));
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(`/?${tripQuery({ drop: "" })}#book`);
  const widget = page.locator("#book");
  await widget.getByLabel("Drop location", { exact: true }).pressSequentially("Salem", { delay: 40 });
  await widget.getByRole("option", { name: /Salem Junction/ }).click();
  await expect(widget.getByLabel("Drop location", { exact: true })).toHaveValue("Salem Junction, Salem, Tamil Nadu");
  expect(searches.length).toBeLessThanOrEqual(2);
  await fillContact(page);
  await widget.getByRole("button", { name: "Get Estimate", exact: true }).click();
  await expect(page.locator("#booking-details").getByText("Approx. 212 km", { exact: true })).toBeVisible();
  await expect(cab(page, "Sedan").getByText("₹3,580")).toBeVisible();
});

test("validation, two-column layout and keyboard date/time dialogs work at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto("/");
  const widget = page.locator("#book");
  await widget.getByRole("button", { name: "Get Estimate", exact: true }).click();
  for (const message of ["Enter a pickup location", "Enter a drop location", "Choose a pickup date", "Choose a pickup time", "Enter a valid 10-digit mobile number", "Enter your full name"]) {
    await expect(widget.getByText(message, { exact: true })).toBeVisible();
  }
  await expect(widget.getByLabel("Pickup location", { exact: true })).toHaveAttribute("aria-invalid", "true");
  const pickupBox = await widget.getByLabel("Pickup location", { exact: true }).boundingBox();
  const dropBox = await widget.getByLabel("Drop location", { exact: true }).boundingBox();
  expect(Math.abs(pickupBox!.y - dropBox!.y)).toBeLessThan(2);
  const dateTrigger = widget.locator('[data-picker-label="Pickup date"]');
  await dateTrigger.click();
  const dateDialog = page.getByRole("dialog", { name: "Choose pickup date", exact: true });
  await expect(dateDialog).toBeVisible();
  expect(await dateDialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await noAxeViolations(page);
  await page.keyboard.press("Escape");
  await expect(dateTrigger).toBeFocused();
  await dateTrigger.click();
  await dateDialog.getByRole("button", { name: "Tomorrow", exact: true }).click();
  const timeTrigger = widget.locator('[data-picker-label="Pickup time"]');
  await timeTrigger.click();
  const timeDialog = page.getByRole("dialog", { name: "Choose pickup time", exact: true });
  await timeDialog.getByRole("button", { name: /^8:00\s*am$/i }).click();
  await expect(timeTrigger).toContainText(/8:00\s*am/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the homepage loads no video on mobile or desktop and shows the logo", async ({ page }) => {
  const videos: string[] = [];
  page.on("request", (request) => { if (/\.(mp4|webm)$/.test(new URL(request.url()).pathname)) videos.push(request.url()); });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("video")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Play taxi video" })).toHaveCount(0);
    await expect(page.locator("header").getByRole("img", { name: "namma oneway drop taxi home" })).toBeVisible();
    await expect(page.locator("#home").getByRole("link", { name: /call now/i })).toHaveCount(0);
    await expect(page.locator("#home").getByRole("button", { name: /swipe to call/i })).toBeVisible();
  }
  expect(videos).toEqual([]);
  await expect(page.locator(".hero-word-one")).toHaveCSS("opacity", "1");
});

test("homepage and 404 have no automated WCAG AA violations", async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await noAxeViolations(page);
  }
  const response = await page.goto("/a-page-that-does-not-exist");
  expect(response?.status()).toBe(404);
  await noAxeViolations(page);
  await page.getByRole("link", { name: "Book taxi", exact: true }).click();
  await expect(page.locator("#book")).toBeVisible();
});

test("legacy URLs preserve queries and redirect to the relevant homepage section", async ({ request }) => {
  for (const [path, hash] of [["/book?pickup=Villupuram&drop=Trichy", "#book"], ["/tariff", "#fleet"], ["/services", "#book"], ["/services/one-way-taxi", "#book"], ["/routes", "#routes"], ["/routes/villupuram-to-chennai", "#routes"], ["/about", "#home"], ["/contact", "#contact"]]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    const destination = new URL(response.headers().location, "http://127.0.0.1:3100");
    expect(destination.pathname).toBe("/");
    expect(destination.hash).toBe(hash);
    if (path.startsWith("/book")) expect(destination.searchParams.get("drop")).toBe("Trichy");
  }
});

test("metadata, structured data, contact links and security headers are consistent", async ({ page, request }) => {
  const response = await page.goto("/");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.nammaonewaydroptaxi.com");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page).toHaveTitle("Villupuram Drop Taxi from ₹15/km | namma oneway drop taxi");
  expect((await page.locator('meta[name="description"]').getAttribute("content"))!.length).toBeLessThanOrEqual(160);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /index, follow/);
  await expect(page.locator('meta[name="keywords"]')).toHaveAttribute("content", /Villupuram drop taxi/);
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /namma oneway drop taxi/);
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#071a2e");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-IN");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/One way drop taxi.*Villupuram/);
  const levels = await page.locator("main h1, main h2, main h3").evaluateAll((nodes) => nodes.map((node) => Number(node.tagName[1])));
  expect(levels[0]).toBe(1);
  levels.forEach((level, index) => { if (index) expect(level - levels[index - 1]).toBeLessThanOrEqual(1); });
  const scripts = page.locator('script[type="application/ld+json"]');
  await expect(scripts).toHaveCount(1);
  const data = JSON.parse(await scripts.textContent() ?? "{}");
  const business = data["@graph"].find((node: { "@type": string }) => node["@type"] === "LocalBusiness");
  expect(business).toMatchObject({ name: brand, telephone: "+917204994218" });
  const missingAlt = await page.locator("img").evaluateAll((images) => images.filter((image) => !image.getAttribute("alt")).length);
  expect(missingAlt).toBe(0);
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: brand, start_url: "/" });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);
  expect((await request.get("/apple-icon.png")).status()).toBe(200);
  const links = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")!));
  for (const href of links.filter((value) => value.startsWith("tel:"))) expect(href).toBe("tel:+917204994218");
  for (const href of links.filter((value) => value.startsWith("https://wa.me"))) expect(new URL(href).pathname).toBe("/917204994218");
  for (const href of links.filter((value) => value.startsWith("#") || value.startsWith("/#"))) expect(await page.locator(new URL(href, page.url()).hash).count()).toBeGreaterThan(0);
  const sitemap = await request.get("/sitemap.xml");
  expect((await sitemap.text()).match(/<loc>/g)).toHaveLength(1);
  expect((await (await request.get("/robots.txt")).text())).toContain("https://www.nammaonewaydroptaxi.com/sitemap.xml");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const localImage = new URL(image!);
  expect((await request.get(localImage.pathname + localImage.search)).status()).toBe(200);
  expect((await request.get("/icon.svg")).status()).toBe(200);
});

test("a long pickup never runs under the use-my-location button", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  const widget = page.locator("#book");
  const input = widget.getByLabel("Pickup location", { exact: true });
  await input.fill("Villupuram New Bus Stand, Tamil Nadu");
  const inputBox = (await input.boundingBox())!;
  const button = (await widget.getByRole("button", { name: "Use my current location" }).boundingBox())!;
  const padding = await input.evaluate((element) => parseFloat(getComputedStyle(element).paddingRight));
  expect(inputBox.x + inputBox.width - padding).toBeLessThanOrEqual(button.x + 1);
});

test("short trips are charged the minimum km", async ({ page }) => {
  await openEstimate(page, { drop: "Pondicherry" });
  await expect(page.locator("#booking-details").getByText("Approx. 45 km", { exact: true })).toBeVisible();
  const sedan = cab(page, "Sedan");
  await expect(sedan.getByText("₹2,350")).toBeVisible();
  await expect(sedan.getByText("130 km × ₹15/km = ₹1,950")).toBeVisible();
  await expect(sedan.getByText("Minimum 130 km for one way")).toBeVisible();
  await expect(page.locator("#fleet").getByText(/Minimum 130 km for one way drops and 250 km for round trips/)).toBeVisible();
});
