import type { TripType, VehicleId } from "@/types/booking";

/**
 * Per-kilometre tariff in rupees, by vehicle category and trip type.
 * This is the single source of truth for every price shown on the site
 * and in the WhatsApp enquiry. Update the numbers here to change pricing.
 */
export const tariff: Record<VehicleId, Record<TripType, number>> = {
  sedan: { "one-way": 15, "round-trip": 14 },
  suv: { "one-way": 20, "round-trip": 19 },
  crysta: { "one-way": 22, "round-trip": 20 },
};

/** Driver allowance (bata) added once to every trip, for every vehicle. */
export const driverBata = 400;

/** Minimum distance charged per trip. Round trips count both ways together. */
export const minimumKm: Record<TripType, number> = { "one-way": 130, "round-trip": 250 };

export const tripTypeLabels: Record<TripType, string> = { "one-way": "One way drop", "round-trip": "Round trip" };

/** What the distance-based estimate does not include; the operator confirms these. */
export const fareExclusions = "Toll, parking and permit charges are extra.";
