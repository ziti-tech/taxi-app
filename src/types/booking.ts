export type TripType = "one-way" | "round-trip";
export type VehicleId = "sedan" | "suv" | "crysta";
export type TripDetails = { tripType: TripType; pickup: string; drop: string; date: string; time: string; returnDate?: string; returnTime?: string };
export type PassengerDetails = { fullName: string; mobile: string; email?: string };
export type Money = { amount: number; currency: "INR" };
export type FareEstimate =
  /** distanceKm is the road distance; billedKm is what is charged (never below minimumKm). */
  | { status: "estimated"; amount: Money; distanceKm: number; billedKm: number; minimumKm: number; ratePerKm: number; kmCharge: number; driverBata: number; message: string }
  | { status: "rate-only"; ratePerKm: number; minimumKm: number; driverBata: number; message: string }
  | { status: "vehicle-required"; message: string };
/** A photo credit, required by the photo's licence where `license` is not CC0. */
export type PhotoCredit = { author: string; license: string; licenseUrl: string; source: string };
export type Vehicle = { id: VehicleId; name: string; exampleModels: string; passengers: number; luggage: number; ac: boolean; availability: "request" | "unavailable"; photo: { src: string; alt: string; credit: PhotoCredit } };
/** `routeKm` is the one-way road distance looked up for the current trip, or null until known. */
export type BookingDraft = { trip: TripDetails | null; vehicleId: string | null; passenger: PassengerDetails | null; routeKm: number | null };
