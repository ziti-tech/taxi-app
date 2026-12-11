import { driverBata, fareExclusions, minimumKm, tariff } from "@/config/tariff";
import { placeAliases, routeDistancesKm, type KnownPlace } from "@/data/development-locations";
import type { FareEstimate, TripDetails, TripType, VehicleId } from "@/types/booking";

const vehicleIds = Object.keys(tariff) as VehicleId[];
export function isTariffVehicle(id: string | null | undefined): id is VehicleId { return Boolean(id && (vehicleIds as string[]).includes(id)); }
export function ratePerKm(vehicleId: VehicleId, tripType: TripType) { return tariff[vehicleId][tripType]; }

const normalize = (value: string) => ` ${value.toLocaleLowerCase("en-IN").replace(/[^a-z0-9]+/g, " ").trim()} `;
const aliasesLongestFirst = Object.entries(placeAliases).sort(([a], [b]) => b.length - a.length);

/** Finds the known place named in free text, e.g. "Near bus stand, Villupuram" → Villupuram. */
export function matchKnownPlace(text: string): KnownPlace | null {
  const haystack = normalize(text);
  for (const [alias, place] of aliasesLongestFirst) if (haystack.includes(` ${alias} `)) return place;
  return null;
}

/** Approximate one-way road distance between two locations, or null when the route is not in the table. */
export function routeDistanceKm(pickup: string, drop: string): number | null {
  const from = matchKnownPlace(pickup); const to = matchKnownPlace(drop);
  if (!from || !to || from === to) return null;
  const entry = routeDistancesKm.find(([a, b]) => (a === from && b === to) || (a === to && b === from));
  return entry ? entry[2] : null;
}

/**
 * Trip distance used for billing: round trips cover the journey both ways.
 * `oneWayKm` is the live road distance when known; otherwise the built-in table is used.
 */
export function tripDistanceKm(trip: Pick<TripDetails, "pickup" | "drop" | "tripType">, oneWayKm?: number | null) {
  const oneWay = oneWayKm ?? routeDistanceKm(trip.pickup, trip.drop);
  return oneWay === null ? null : trip.tripType === "round-trip" ? oneWay * 2 : oneWay;
}

export function estimateFare(trip: Pick<TripDetails, "pickup" | "drop" | "tripType">, vehicleId: string | null | undefined, oneWayKm?: number | null): FareEstimate {
  if (!isTariffVehicle(vehicleId)) return { status: "vehicle-required", message: "Choose a vehicle to see its per-km rate." };
  const rate = ratePerKm(vehicleId, trip.tripType);
  const distanceKm = tripDistanceKm(trip, oneWayKm);
  const minimum = minimumKm[trip.tripType];
  if (distanceKm === null) return { status: "rate-only", ratePerKm: rate, driverBata, minimumKm: minimum, message: `₹${rate}/km (minimum ${minimum} km) + ₹${driverBata} driver bata. The operator will confirm the distance for this route. ${fareExclusions}` };
  const billedKm = Math.max(distanceKm, minimum);
  const kmCharge = billedKm * rate;
  const kmText = billedKm > distanceKm ? `Minimum ${minimum} km charged (approx. ${distanceKm} km by road)` : `Approx. ${distanceKm} km by road`;
  return { status: "estimated", ratePerKm: rate, distanceKm, billedKm, minimumKm: minimum, kmCharge, driverBata, amount: { amount: kmCharge + driverBata, currency: "INR" }, message: `${kmText} × ₹${rate}/km + ₹${driverBata} driver bata. Final km confirmed by the operator. ${fareExclusions}` };
}

export function formatInr(amount: number) { return `₹${amount.toLocaleString("en-IN")}`; }

/** One-line fare text for summaries and the WhatsApp message. */
export function describeFare(fare: FareEstimate) {
  if (fare.status === "estimated") return `${formatInr(fare.amount.amount)} estimated (${describeKm(fare)} × ₹${fare.ratePerKm}/km = ${formatInr(fare.kmCharge)} + driver bata ${formatInr(fare.driverBata)})`;
  if (fare.status === "rate-only") return `₹${fare.ratePerKm}/km (minimum ${fare.minimumKm} km) + driver bata ${formatInr(fare.driverBata)}, distance to be confirmed`;
  return "To be confirmed";
}

/** "approx. 165 km", or "minimum 130 km (approx. 45 km)" when the trip is shorter than the minimum. */
export function describeKm(fare: Extract<FareEstimate, { status: "estimated" }>) {
  return fare.billedKm > fare.distanceKm ? `minimum ${fare.billedKm} km (approx. ${fare.distanceKm} km)` : `approx. ${fare.distanceKm} km`;
}
