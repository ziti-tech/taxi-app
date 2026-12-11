import { describe, expect, it, vi } from "vitest";
import { geocode, parsePhotonResults, rememberPlace, resolveRouteKm, searchKnownPlaces, searchPlaces } from "./geo";

const photonBody = { features: [
  { geometry: { coordinates: [79.6515, 12.2262] }, properties: { name: "Tindivanam", county: "Tindivanam", state: "Tamil Nadu", countrycode: "IN", osm_type: "N", osm_id: "1" } },
  { geometry: { coordinates: [79.6515, 12.2292] }, properties: { name: "Tindivanam", city: "Tindivanam", state: "Tamil Nadu", countrycode: "IN", osm_type: "N", osm_id: "2" } },
  { geometry: { coordinates: [78.1, 11.66] }, properties: { name: "Salem Junction", city: "Salem", state: "Tamil Nadu", countrycode: "IN", osm_type: "N", osm_id: "3" } },
  { geometry: { coordinates: [80.3, 7.2] }, properties: { name: "Kandy", state: "Central Province", countrycode: "LK" } },
  { geometry: { coordinates: [79.1, 12.1] }, properties: { state: "Tamil Nadu", countrycode: "IN" } },
] };
const json = (body: unknown, ok = true) => Promise.resolve({ ok, status: ok ? 200 : 503, json: () => Promise.resolve(body) } as Response);

describe("OpenStreetMap place search", () => {
  it("builds readable Indian suggestions and drops duplicates, other countries and unnamed places", () => {
    expect(parsePhotonResults(photonBody)).toEqual([
      { id: "osm-N1", label: "Tindivanam, Tamil Nadu", detail: "Tamil Nadu", point: { lat: 12.2262, lon: 79.6515 } },
      { id: "osm-N3", label: "Salem Junction, Salem, Tamil Nadu", detail: "Salem, Tamil Nadu", point: { lat: 11.66, lon: 78.1 } },
    ]);
    expect(parsePhotonResults({ nope: true })).toEqual([]);
  });

  it("biases searches to Villupuram and South India", async () => {
    const fetchImpl = vi.fn(() => json(photonBody));
    await searchPlaces("tindi", undefined, fetchImpl as unknown as typeof fetch);
    const url = new URL(String((fetchImpl.mock.calls[0] as unknown[])[0]));
    expect(url.origin + url.pathname).toBe("https://photon.komoot.io/api/");
    expect(url.searchParams.get("q")).toBe("tindi");
    expect(url.searchParams.get("lat")).toBe("11.94");
    expect(url.searchParams.get("bbox")).toBe("74,8,80.6,15.6");
  });

  it("offers popular places instantly with their coordinates", () => {
    expect(searchKnownPlaces("chen").map((item) => item.label)).toEqual(["Chennai", "Chennai Airport"]);
    expect(searchKnownPlaces("")).toEqual([]);
  });

  it("uses the exact point of a picked suggestion without another lookup", async () => {
    const fetchImpl = vi.fn();
    rememberPlace("Gingee Fort, Tamil Nadu", { lat: 12.25, lon: 79.4 });
    expect(await geocode("Gingee Fort, Tamil Nadu", undefined, fetchImpl as unknown as typeof fetch)).toEqual({ lat: 12.25, lon: 79.4 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("road distance", () => {
  it("geocodes typed places and rounds the OSRM driving distance to whole km", async () => {
    const fetchImpl = vi.fn((url: string) => url.startsWith("https://router.project-osrm.org/")
      ? json({ code: "Ok", routes: [{ distance: 211_640 }] })
      : json(photonBody));
    expect(await resolveRouteKm("Villupuram", "Salem bus stand", undefined, fetchImpl as unknown as typeof fetch)).toBe(212);
    const osrm = String(fetchImpl.mock.calls.find(([url]) => url.includes("osrm"))![0]);
    expect(osrm).toContain("/route/v1/driving/79.4861,11.9401;79.6515,12.2262?overview=false");
  });

  it("falls back to the built-in table when the services fail", async () => {
    const fetchImpl = vi.fn(() => json({}, false));
    expect(await resolveRouteKm("Near bus stand, Villupuram", "Trichy", undefined, fetchImpl as unknown as typeof fetch)).toBe(167);
    expect(await resolveRouteKm("Tindivanam market", "Salem", undefined, fetchImpl as unknown as typeof fetch)).toBeNull();
  });
});
