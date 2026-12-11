import { describe, expect, it } from "vitest";
import { tariff } from "@/config/tariff";
import type { TripDetails } from "@/types/booking";
import { describeFare, estimateFare, matchKnownPlace, routeDistanceKm, tripDistanceKm } from "./fare";

const oneWay: TripDetails = { tripType: "one-way", pickup: "Villupuram", drop: "Chennai", date: "2026-08-21", time: "08:30" };
const roundTrip: TripDetails = { ...oneWay, tripType: "round-trip", returnDate: "2026-08-22", returnTime: "18:00" };

describe("per-km tariff", () => {
  it("matches the approved rates", () => {
    expect(tariff).toEqual({
      sedan: { "one-way": 15, "round-trip": 14 },
      suv: { "one-way": 20, "round-trip": 19 },
      crysta: { "one-way": 22, "round-trip": 20 },
    });
  });

  it.each([
    ["sedan", "one-way", 165 * 15 + 400], ["sedan", "round-trip", 330 * 14 + 400],
    ["suv", "one-way", 165 * 20 + 400], ["suv", "round-trip", 330 * 19 + 400],
    ["crysta", "one-way", 165 * 22 + 400], ["crysta", "round-trip", 330 * 20 + 400],
  ] as const)("prices %s %s as distance × rate + driver bata", (vehicle, tripType, expected) => {
    const fare = estimateFare(tripType === "one-way" ? oneWay : roundTrip, vehicle);
    expect(fare.status).toBe("estimated");
    if (fare.status === "estimated") expect(fare.amount.amount).toBe(expected);
  });

  it("bills round trips for both directions", () => {
    expect(tripDistanceKm(oneWay)).toBe(165);
    expect(tripDistanceKm(roundTrip)).toBe(330);
  });

  it("prefers a live road distance over the built-in table", () => {
    const fare = estimateFare({ ...oneWay, drop: "Salem" }, "sedan", 212);
    expect(fare).toMatchObject({ status: "estimated", distanceKm: 212, amount: { amount: 212 * 15 + 400 }, kmCharge: 212 * 15, driverBata: 400 });
    expect(tripDistanceKm(roundTrip, 170)).toBe(340);
  });

  it("shows the per-km rate when the distance is unknown", () => {
    const fare = estimateFare({ ...oneWay, drop: "Salem" }, "suv");
    expect(fare).toMatchObject({ status: "rate-only", ratePerKm: 20 });
    expect(describeFare(fare)).toBe("₹20/km + driver bata ₹400, distance to be confirmed");
  });

  it("asks for a vehicle before quoting", () => {
    expect(estimateFare(oneWay, null).status).toBe("vehicle-required");
    expect(estimateFare(oneWay, "innova").status).toBe("vehicle-required");
  });
});

describe("place matching", () => {
  it.each([
    ["Near new bus stand, Villupuram", "Villupuram"], ["Puducherry", "Pondicherry"], ["Bengaluru", "Bangalore"],
    ["Chennai Airport", "Chennai Airport"], ["Chennai International Airport T1", "Chennai Airport"], ["Pondicherry Airport", "Pondicherry Airport"],
    ["Tiruchirappalli", "Trichy"], ["Salem", null],
  ])("maps %s to %s", (text, place) => expect(matchKnownPlace(text)).toBe(place));

  it("is symmetric and ignores same-place trips", () => {
    expect(routeDistanceKm("Chennai", "Villupuram")).toBe(routeDistanceKm("Villupuram", "Chennai"));
    expect(routeDistanceKm("Villupuram", "Villupuram bus stand")).toBeNull();
  });

  it("does not mistake a word inside another word for a place", () => {
    expect(matchKnownPlace("Chennaiyil")).toBeNull();
  });
});
