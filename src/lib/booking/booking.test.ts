import { describe, expect, it } from "vitest";
import { createBookingFormSchema, createTripSchema } from "@/schemas/booking";
import { normalizeIndianMobile } from "./phone";
import { isKnownVehicle, parsePreferredVehicle, parseStoredTrip, parseTripPrefill } from "./booking-draft";
import type { TripDetails } from "@/types/booking";

const now = new Date("2026-08-20T00:00:00Z");
const trip: TripDetails = { tripType: "one-way", pickup: "Villupuram", drop: "Chennai", date: "2026-08-21", time: "08:30" };
const contact = { fullName: "Test Passenger", mobile: "9876543210", email: "" };

describe("trip schema", () => {
  it("accepts a valid one-way trip", () => expect(createTripSchema(now).safeParse(trip).success).toBe(true));
  it("accepts a valid overnight round trip", () => expect(createTripSchema(now).safeParse({ ...trip, tripType: "round-trip", returnDate: "2026-08-22", returnTime: "01:00" }).success).toBe(true));
  it("rejects a past pickup", () => expect(createTripSchema(now).safeParse({ ...trip, date: "2026-08-19" }).success).toBe(false));
  it("rejects return before pickup", () => expect(createTripSchema(now).safeParse({ ...trip, tripType: "round-trip", returnDate: "2026-08-21", returnTime: "07:30" }).success).toBe(false));
});

describe("single booking form", () => {
  it("accepts a trip with name and mobile, email optional", () => expect(createBookingFormSchema(now).safeParse({ ...trip, ...contact }).success).toBe(true));
  it("points each problem at its own field", () => {
    const result = createBookingFormSchema(now).safeParse({ ...trip, drop: "villupuram", fullName: "", mobile: "123", email: "nope" });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0]).sort()).toEqual(["drop", "email", "fullName", "mobile"]);
  });
});

describe("phone normalization", () => { it.each([["9876543210", "+919876543210"], ["+91 9876543210", "+919876543210"], ["12345", null]])("normalizes %s", (input, expected) => expect(normalizeIndianMobile(input)).toBe(expected)); });

describe("links and stored trips", () => {
  it("prefills only valid trip fields from a link", () => {
    expect(parseTripPrefill(new URLSearchParams("pickup=Villupuram&drop=Chennai&date=bad&time=99:00&tripType=outstation"))).toEqual({ pickup: "Villupuram", drop: "Chennai", date: "" });
    expect(parseTripPrefill(new URLSearchParams("pickup=&drop=Chennai"))).toEqual({ pickup: "", drop: "Chennai" });
  });
  it("restores a saved trip and ignores broken storage", () => {
    expect(parseStoredTrip(JSON.stringify({ trip }))).toEqual(trip);
    expect(parseStoredTrip("{not json")).toEqual({});
  });
  it("accepts only known vehicles", () => {
    expect(isKnownVehicle("crysta")).toBe(true);
    expect(isKnownVehicle("innova")).toBe(false);
    expect(parsePreferredVehicle(new URLSearchParams("vehicle=suv"))).toBe("suv");
  });
});
