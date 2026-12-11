"use client";
import { useEffect, useReducer, useRef, useState } from "react";
import { bookingConfig } from "@/config/booking";
import { siteConfig } from "@/config/site";
import { emptyDraft, isVehicleEligible, parsePreferredVehicle, parseStoredDraft, parseTripSearchParams, saveDraft, updateDraftTrip } from "@/lib/booking/booking-draft";
import { resolveRouteKm } from "@/lib/booking/geo";
import { createWhatsAppHandoff, type WhatsAppHandoff } from "@/lib/booking/whatsapp-handoff";
import type { BookingDraft, BookingStep, PassengerDetails, TripDetails } from "@/types/booking";
import { BookingProgress } from "./booking-progress";
import { BookingSummary } from "./booking-summary";
import { ConfirmationStep } from "./confirmation-step";
import { PassengerStep } from "./passenger-step";
import { ReviewStep } from "./review-step";
import { RideStep } from "./ride-step";
import { TripStep } from "./trip-step";

/** `routeTrip` is the trip the current `draft.routeKm` was looked up for. */
type State = { step: BookingStep; draft: BookingDraft; result: WhatsAppHandoff | null; routeTrip: TripDetails | null };
type Action = { type: "hydrate"; draft: BookingDraft; step: BookingStep } | { type: "trip"; trip: TripDetails } | { type: "vehicle"; id: string } | { type: "passenger"; passenger: PassengerDetails } | { type: "step"; step: BookingStep } | { type: "prepared"; result: WhatsAppHandoff } | { type: "distance"; trip: TripDetails; km: number | null };
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate": return { ...state, draft: action.draft, step: action.step };
    case "trip": return { ...state, step: "ride", draft: updateDraftTrip(state.draft, action.trip) };
    case "vehicle": return { ...state, draft: { ...state.draft, vehicleId: action.id } };
    case "passenger": return { ...state, step: "review", draft: { ...state.draft, passenger: action.passenger } };
    case "step": return { ...state, step: action.step };
    case "prepared": return { ...state, step: "confirmation", result: action.result };
    case "distance": return action.trip === state.draft.trip ? { ...state, routeTrip: action.trip, draft: { ...state.draft, routeKm: action.km } } : state;
  }
}
export function BookingFlow({ initialQuery, startAtRide = false, onDraftChange, onNewBooking }: { initialQuery: string; startAtRide?: boolean; onDraftChange: (draft: BookingDraft) => void; onNewBooking: () => void }) {
  const [state, dispatch] = useReducer(reducer, { step: "trip", draft: emptyDraft, result: null, routeTrip: null });
  const [hydrated, setHydrated] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      const params = new URLSearchParams(initialQuery);
      const urlTrip = parseTripSearchParams(params);
      const preferredVehicle = parsePreferredVehicle(params);
      let stored = emptyDraft;
      try { stored = parseStoredDraft(sessionStorage.getItem(bookingConfig.storageKey)); } catch { /* Continue without browser storage. */ }
      const restored = urlTrip ? updateDraftTrip(stored, urlTrip) : stored;
      const vehicleId = preferredVehicle && (!restored.trip || isVehicleEligible(preferredVehicle, restored.trip.passengers)) ? preferredVehicle : restored.vehicleId;
      const draft = { ...restored, vehicleId };
      const showRides = startAtRide && Boolean(urlTrip);
      dispatch({ type: "hydrate", draft, step: showRides ? "ride" : "trip" });
      setHydrated(true);
    });
    return () => { active = false; };
  }, [initialQuery, startAtRide]);
  useEffect(() => {
    if (!hydrated) return;
    onDraftChange(state.draft);
    saveDraft(state.draft);
  }, [hydrated, state.draft, state.step, onDraftChange]);
  useEffect(() => {
    const trip = state.draft.trip;
    if (!hydrated || !trip) return;
    const controller = new AbortController();
    resolveRouteKm(trip.pickup, trip.drop, controller.signal)
      .then((km) => { if (!controller.signal.aborted) dispatch({ type: "distance", trip, km }); })
      .catch(() => { if (!controller.signal.aborted) dispatch({ type: "distance", trip, km: null }); });
    return () => controller.abort();
  }, [hydrated, state.draft.trip]);
  const distanceLoading = Boolean(state.draft.trip) && state.routeTrip !== state.draft.trip;
  useEffect(() => {
    if (hydrated) contentRef.current?.querySelector<HTMLElement>("h2[tabindex]")?.focus();
  }, [hydrated, state.step]);
  function handleTrip(trip: TripDetails) { dispatch({ type: "trip", trip }); }
  function prepareWhatsApp() {
    setSubmitError(null);
    try {
      const result = createWhatsAppHandoff(state.draft, siteConfig.whatsapp);
      dispatch({ type: "prepared", result });
      // User-initiated navigation only. WhatsApp requires the user to review and tap Send.
      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch {
      setSubmitError("Please recheck the trip date, contact details and vehicle. If the pickup time has passed, edit the trip before continuing.");
    }
  }
  if (!hydrated) return <div className="container-site py-12" role="status">Preparing your booking form…</div>;
  return <div className="container-site py-8 md:py-12">
    <BookingProgress step={state.step} />
    <div className={state.step === "confirmation" ? "mx-auto max-w-3xl" : "grid min-w-0 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] xl:items-start xl:gap-8"}>
      <div ref={contentRef} className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-7 lg:p-9">
        {state.step === "trip" && <TripStep initial={state.draft.trip} onContinue={handleTrip} />}
        {state.step === "ride" && state.draft.trip && <RideStep trip={state.draft.trip} routeKm={distanceLoading ? null : state.draft.routeKm} distanceLoading={distanceLoading} selected={state.draft.vehicleId} onSelect={(id) => dispatch({ type: "vehicle", id })} onBack={() => dispatch({ type: "step", step: "trip" })} onContinue={() => dispatch({ type: "step", step: "details" })} />}
        {state.step === "details" && <PassengerStep initial={state.draft.passenger} onBack={() => dispatch({ type: "step", step: "ride" })} onContinue={(passenger) => dispatch({ type: "passenger", passenger })} />}
        {state.step === "review" && <ReviewStep draft={state.draft} submitting={false} submitError={submitError} onEdit={(step) => dispatch({ type: "step", step })} onBack={() => dispatch({ type: "step", step: "details" })} onSubmit={prepareWhatsApp} distanceLoading={distanceLoading} />}
        {state.step === "confirmation" && state.result && <ConfirmationStep draft={state.draft} result={state.result} onNewBooking={onNewBooking} onEdit={() => dispatch({ type: "step", step: "review" })} />}
      </div>
      {state.step !== "confirmation" && <div className="xl:sticky xl:top-28"><BookingSummary draft={state.draft} compact={state.step === "trip"} /></div>}
    </div>
  </div>;
}
