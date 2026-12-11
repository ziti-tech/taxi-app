import { describe, expect, it } from "vitest";
import { createTripSchema } from "@/schemas/booking";
import { normalizeIndianMobile } from "./phone";
import { emptyDraft, isVehicleEligible, parseTripSearchParams, updateDraftTrip } from "./booking-draft";
import type { TripDetails } from "@/types/booking";

const now = new Date("2026-08-20T00:00:00Z");
const trip: TripDetails = { tripType: "one-way", pickup: "Villupuram", drop: "Chennai", date: "2026-08-21", time: "08:30", passengers: 2 };
describe("trip schema", () => {
  it("accepts a valid one-way trip", () => expect(createTripSchema(now).safeParse(trip).success).toBe(true));
  it("accepts a valid overnight round trip", () => expect(createTripSchema(now).safeParse({ ...trip, tripType: "round-trip", returnDate: "2026-08-22", returnTime: "01:00" }).success).toBe(true));
  it("rejects a past pickup", () => expect(createTripSchema(now).safeParse({ ...trip, date: "2026-08-19" }).success).toBe(false));
  it("rejects return before pickup", () => expect(createTripSchema(now).safeParse({ ...trip, tripType: "round-trip", returnDate: "2026-08-21", returnTime: "07:30" }).success).toBe(false));
});
describe("phone normalization", () => { it.each([["9876543210", "+919876543210"], ["+91 9876543210", "+919876543210"], ["12345", null]])("normalizes %s", (input, expected) => expect(normalizeIndianMobile(input)).toBe(expected)); });
describe("eligibility and draft invalidation", () => { it("disables undersized vehicles", () => { expect(isVehicleEligible("sedan", 5)).toBe(false); expect(isVehicleEligible("suv", 7)).toBe(false); expect(isVehicleEligible("crysta", 7)).toBe(true); }); it("clears a selected vehicle after passenger count increases", () => { const draft = { ...emptyDraft, trip, vehicleId: "sedan" }; expect(updateDraftTrip(draft, { ...trip, passengers: 6 }).vehicleId).toBeNull(); }); });
describe("URL validation", () => { it("rejects an invalid prefill", () => expect(parseTripSearchParams(new URLSearchParams("pickup=X&drop=X&date=bad&time=99:00"), now)).toBeNull()); it("treats a legacy outstation link as a one way drop", () => expect(parseTripSearchParams(new URLSearchParams("tripType=outstation&pickup=Villupuram&drop=Chennai&date=2026-08-21&time=08:30"), now)?.tripType).toBe("one-way")); });
