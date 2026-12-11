"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { loadTrip, parsePreferredVehicle, parseTripPrefill, saveTrip, type StoredTrip } from "@/lib/booking/booking-draft";
import { normalizeIndianMobile } from "@/lib/booking/phone";
import type { BookingFormValues } from "@/schemas/booking";
import type { PassengerDetails, TripDetails } from "@/types/booking";

type Selection = { prefill: StoredTrip; vehicleId: string | null; revision: number };
/** A submitted booking form waiting for the customer to pick a cab. */
export type BookingRequest = { trip: TripDetails; passenger: PassengerDetails; vehicleId: string | null; revision: number };
type BookingContextValue = {
  selection: Selection;
  request: BookingRequest | null;
  selectTrip: (prefill: StoredTrip, vehicleId?: string) => void;
  startBooking: (values: BookingFormValues) => void;
  closeBooking: () => void;
};

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [selection, setSelection] = useState<Selection>({ prefill: {}, vehicleId: null, revision: 0 });
  const [request, setRequest] = useState<BookingRequest | null>(null);

  useEffect(() => {
    let active = true;
    let lastQuery: string | null = null;
    function restore() {
      if (!active) return;
      const query = window.location.search;
      if (query === lastQuery) return;
      const changed = lastQuery !== null;
      lastQuery = query;
      const params = new URLSearchParams(query);
      setSelection((previous) => ({ prefill: { ...loadTrip(), ...parseTripPrefill(params) }, vehicleId: parsePreferredVehicle(params) ?? previous.vehicleId, revision: previous.revision + 1 }));
      if (changed) setRequest(null);
    }
    void Promise.resolve().then(restore);
    window.addEventListener("popstate", restore);
    return () => { active = false; window.removeEventListener("popstate", restore); };
  }, []);

  function selectTrip(prefill: StoredTrip, vehicleId?: string) {
    setSelection((previous) => ({ prefill, vehicleId: vehicleId ?? previous.vehicleId, revision: previous.revision + 1 }));
    setRequest(null);
  }

  function startBooking(values: BookingFormValues) {
    const { fullName, mobile, email, ...form } = values;
    const trip: TripDetails = { ...form, ...(form.tripType === "round-trip" ? {} : { returnDate: undefined, returnTime: undefined }) };
    saveTrip(trip);
    setRequest((previous) => ({ trip, passenger: { fullName: fullName.trim(), mobile: normalizeIndianMobile(mobile) ?? mobile, email: email || undefined }, vehicleId: selection.vehicleId, revision: (previous?.revision ?? 0) + 1 }));
  }

  return (
    <BookingContext value={{ selection, request, selectTrip, startBooking, closeBooking: () => setRequest(null) }}>
      {children}
    </BookingContext>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) throw new Error("Booking controls must be inside BookingProvider.");
  return context;
}

export function BookingLink({ prefill = {}, vehicleId, children, ...props }: Omit<React.ComponentProps<"a">, "href"> & { prefill?: StoredTrip; vehicleId?: string }) {
  const { selectTrip } = useBooking();
  return <a {...props} href="#book" onClick={(event) => {
    props.onClick?.(event);
    if (!event.defaultPrevented) selectTrip(prefill, vehicleId);
  }}>{children}</a>;
}
