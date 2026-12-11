import { developmentLocations, knownPlaceCoords } from "@/data/development-locations";
import { matchKnownPlace, routeDistanceKm } from "./fare";
import type { LocationSuggestion } from "./location-provider";

/**
 * Free, keyless OpenStreetMap services:
 * - Photon (photon.komoot.io): place search built for type-ahead suggestions.
 * - OSRM (router.project-osrm.org): driving distance between two points.
 * Both are public community servers with fair-use limits, so requests are debounced,
 * cached and always have an offline fallback (the known-place table).
 */
export const PHOTON_URL = "https://photon.komoot.io/api/";
export const OSRM_URL = "https://router.project-osrm.org/route/v1/driving/";
/** Results are biased towards Villupuram and limited to South India. */
const searchBias = { lat: "11.94", lon: "79.49", bbox: "74,8,80.6,15.6" };
const requestTimeoutMs = 6000;

export type GeoPoint = { lat: number; lon: number };
type Fetch = typeof fetch;

const placeCache = new Map<string, GeoPoint>();
const cacheKey = (label: string) => label.trim().toLocaleLowerCase("en-IN");
const storageKey = "villupuram-taxi-place-coords-v1";

function loadStoredPlaces() {
  if (typeof sessionStorage === "undefined" || placeCache.size) return;
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? "{}");
    if (stored && typeof stored === "object") for (const [label, point] of Object.entries(stored)) if (isPoint(point)) placeCache.set(label, point);
  } catch { /* Storage is optional. */ }
}
function isPoint(value: unknown): value is GeoPoint {
  const point = value as GeoPoint;
  return Boolean(point) && Number.isFinite(point.lat) && Number.isFinite(point.lon) && Math.abs(point.lat) <= 90 && Math.abs(point.lon) <= 180;
}

/** Remembers the exact coordinates of a suggestion the customer picked, so distance uses that point. */
export function rememberPlace(label: string, point: GeoPoint) {
  loadStoredPlaces();
  placeCache.set(cacheKey(label), point);
  try { sessionStorage.setItem(storageKey, JSON.stringify(Object.fromEntries([...placeCache].slice(-40)))); } catch { /* Storage is optional. */ }
}

/** Instant suggestions from the built-in list of common places. */
export function searchKnownPlaces(query: string): LocationSuggestion[] {
  const value = query.trim().toLocaleLowerCase("en-IN");
  if (!value) return [];
  return developmentLocations.filter((label) => label.toLocaleLowerCase("en-IN").includes(value)).slice(0, 4)
    .map((label) => ({ id: `known-${label.toLocaleLowerCase("en-IN").replace(/\W+/g, "-")}`, label, detail: "Popular place", point: knownPlaceCoords[label] }));
}

type PhotonFeature = { geometry?: { coordinates?: [number, number] }; properties?: Record<string, string | undefined> };

/** Turns Photon results into readable, de-duplicated suggestions such as "Tindivanam, Tamil Nadu". */
export function parsePhotonResults(body: unknown): LocationSuggestion[] {
  const features = (body as { features?: PhotonFeature[] })?.features;
  if (!Array.isArray(features)) return [];
  const seen = new Set<string>();
  const suggestions: LocationSuggestion[] = [];
  for (const feature of features) {
    const props = feature.properties ?? {};
    const [lon, lat] = feature.geometry?.coordinates ?? [];
    if (props.countrycode && props.countrycode !== "IN") continue;
    const street = [props.housenumber, props.street].filter(Boolean).join(" ");
    const main = props.name || street;
    const point = { lat, lon };
    if (!main || !isPoint(point)) continue;
    const area = [props.locality, props.district, props.city, props.county].find((part) => part && part !== main);
    const detail = [area, props.state].filter(Boolean).join(", ");
    const label = [main, area, props.state].filter(Boolean).join(", ").slice(0, 120);
    if (seen.has(cacheKey(label))) continue;
    seen.add(cacheKey(label));
    suggestions.push({ id: `osm-${props.osm_type ?? ""}${props.osm_id ?? label}`, label, detail: detail || undefined, point });
  }
  return suggestions;
}

async function photon(query: string, limit: number, signal?: AbortSignal, fetchImpl: Fetch = fetch) {
  const params = new URLSearchParams({ q: query.trim(), limit: String(limit), lang: "en", ...searchBias });
  const response = await fetchImpl(`${PHOTON_URL}?${params}`, { signal: withTimeout(signal) });
  if (!response.ok) throw new Error(`Place search failed (${response.status})`);
  return parsePhotonResults(await response.json());
}

/** Address and landmark suggestions from OpenStreetMap. */
export function searchPlaces(query: string, signal?: AbortSignal, fetchImpl?: Fetch) { return photon(query, 6, signal, fetchImpl); }

/** Coordinates for typed text: a picked suggestion, a known place, or the best OpenStreetMap match. */
export async function geocode(text: string, signal?: AbortSignal, fetchImpl?: Fetch): Promise<GeoPoint | null> {
  loadStoredPlaces();
  const cached = placeCache.get(cacheKey(text));
  if (cached) return cached;
  const known = matchKnownPlace(text);
  if (known && cacheKey(text) === cacheKey(known)) return knownPlaceCoords[known];
  const [first] = await photon(text, 1, signal, fetchImpl);
  if (first?.point) { placeCache.set(cacheKey(text), first.point); return first.point; }
  return known ? knownPlaceCoords[known] : null;
}

/** Driving distance in whole km between two points, from OSRM. */
export async function drivingDistanceKm(from: GeoPoint, to: GeoPoint, signal?: AbortSignal, fetchImpl: Fetch = fetch): Promise<number | null> {
  const coords = `${from.lon},${from.lat};${to.lon},${to.lat}`;
  const response = await fetchImpl(`${OSRM_URL}${coords}?overview=false`, { signal: withTimeout(signal) });
  if (!response.ok) throw new Error(`Distance lookup failed (${response.status})`);
  const body = await response.json() as { code?: string; routes?: { distance?: number }[] };
  const meters = body.code === "Ok" ? body.routes?.[0]?.distance : undefined;
  return typeof meters === "number" && meters > 0 ? Math.max(1, Math.round(meters / 1000)) : null;
}

const routeCache = new Map<string, number | null>();

/**
 * One-way road km for a trip. Uses live OpenStreetMap routing, and falls back to the
 * built-in table when the services are unreachable or a place cannot be found.
 */
export async function resolveRouteKm(pickup: string, drop: string, signal?: AbortSignal, fetchImpl?: Fetch): Promise<number | null> {
  const key = `${cacheKey(pickup)}→${cacheKey(drop)}`;
  if (routeCache.has(key)) return routeCache.get(key)!;
  const fallback = routeDistanceKm(pickup, drop);
  try {
    const [from, to] = await Promise.all([geocode(pickup, signal, fetchImpl), geocode(drop, signal, fetchImpl)]);
    const km = from && to ? await drivingDistanceKm(from, to, signal, fetchImpl) : null;
    const result = km ?? fallback;
    routeCache.set(key, result);
    return result;
  } catch (error) {
    if (signal?.aborted) throw error;
    return fallback;
  }
}

function withTimeout(signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(requestTimeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

/** Readable address for the device's current position (used for "Use my current location"). */
export async function reverseGeocode(point: GeoPoint, signal?: AbortSignal, fetchImpl: Fetch = fetch): Promise<LocationSuggestion | null> {
  const params = new URLSearchParams({ lat: String(point.lat), lon: String(point.lon), lang: "en", limit: "1" });
  const response = await fetchImpl(`${PHOTON_URL.replace("/api/", "/reverse")}?${params}`, { signal: withTimeout(signal) });
  if (!response.ok) throw new Error(`Address lookup failed (${response.status})`);
  const [first] = parsePhotonResults(await response.json());
  return first ? { ...first, point } : null;
}
