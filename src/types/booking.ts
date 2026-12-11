export type TripType = "one-way" | "round-trip";
export type VehicleId = "sedan" | "suv" | "crysta";
export type TripDetails = { tripType: TripType; pickup: string; drop: string; date: string; time: string; returnDate?: string; returnTime?: string; passengers: number };
export type PassengerDetails = { fullName: string; mobile: string; email?: string; pickupNote?: string };
export type Money = { amount: number; currency: "INR" };
export type FareEstimate =
  | { status: "estimated"; amount: Money; distanceKm: number; ratePerKm: number; message: string }
  | { status: "rate-only"; ratePerKm: number; message: string }
  | { status: "vehicle-required"; message: string };
export type Vehicle = { id: VehicleId; name: string; exampleModels: string; passengers: number; luggage: number; ac: boolean; availability: "request" | "unavailable" };
export type BookingDraft = { trip: TripDetails | null; vehicleId: string | null; passenger: PassengerDetails | null };
export type BookingStep = "trip" | "ride" | "details" | "review" | "confirmation";
