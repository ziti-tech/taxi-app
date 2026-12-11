import { bookingConfig } from "@/config/booking";
import { bookingVehicles } from "@/data/booking-vehicles";
import { isValidDateString } from "./date-time";
import type { TripDetails, TripType } from "@/types/booking";

const tripTypes: TripType[] = ["one-way", "round-trip"];
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isKnownVehicle(id: string | null | undefined) { return Boolean(id && bookingVehicles.some((vehicle) => vehicle.id === id && vehicle.availability !== "unavailable")); }

/** Trip fields saved for this browser tab so the form survives a reload. Contact details are not stored. */
export type StoredTrip = Partial<TripDetails>;

export function parseStoredTrip(value: string | null): StoredTrip {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return {};
    const trip = (parsed as { trip?: unknown }).trip;
    return trip && typeof trip === "object" ? cleanTrip(trip as Record<string, unknown>) : {};
  } catch { return {}; }
}

function cleanTrip(source: Record<string, unknown>): StoredTrip {
  const text = (key: string) => typeof source[key] === "string" ? (source[key] as string) : null;
  const trip: StoredTrip = {};
  const tripType = text("tripType");
  if (tripTypes.includes(tripType as TripType)) trip.tripType = tripType as TripType;
  for (const key of ["pickup", "drop"] as const) { const value = text(key)?.trim(); if (value !== undefined && value !== null && value.length <= 120) trip[key] = value; }
  for (const key of ["date", "returnDate"] as const) { const value = text(key); if (value !== null) trip[key] = isValidDateString(value) ? value : ""; }
  for (const key of ["time", "returnTime"] as const) { const value = text(key); if (value && timePattern.test(value)) trip[key] = value; }
  return trip;
}

/** Trip fields from a link such as /?pickup=Villupuram&drop=Chennai. Unknown or invalid values are ignored. */
export function parseTripPrefill(params: URLSearchParams): StoredTrip {
  const source: Record<string, unknown> = {};
  for (const key of ["tripType", "pickup", "drop", "date", "time", "returnDate", "returnTime"]) { const value = params.get(key); if (value !== null) source[key] = value; }
  return cleanTrip(source);
}

export function parsePreferredVehicle(params: URLSearchParams) { const id = params.get("vehicle"); return isKnownVehicle(id) ? id : null; }

export function saveTrip(trip: StoredTrip) { try { sessionStorage.setItem(bookingConfig.storageKey, JSON.stringify({ trip })); } catch { /* Booking remains usable when storage is unavailable. */ } }
export function loadTrip(): StoredTrip { try { return parseStoredTrip(sessionStorage.getItem(bookingConfig.storageKey)); } catch { return {}; } }
