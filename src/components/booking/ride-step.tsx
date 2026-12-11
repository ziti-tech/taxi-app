"use client";
import { IndianRupee, LoaderCircle, Route } from "lucide-react";
import { tripTypeLabels } from "@/config/tariff";
import { bookingVehicles } from "@/data/booking-vehicles";
import { isVehicleEligible } from "@/lib/booking/booking-draft";
import { estimateFare, formatInr, tripDistanceKm } from "@/lib/booking/fare";
import type { TripDetails } from "@/types/booking";
import { VehicleOption } from "./vehicle-option";

export function RideStep({ trip, routeKm, distanceLoading, selected, onSelect, onBack, onContinue }: { trip: TripDetails; routeKm: number | null; distanceLoading: boolean; selected: string | null; onSelect: (id: string) => void; onBack: () => void; onContinue: () => void }) {
  const eligibleVehicles = bookingVehicles.filter((vehicle) => isVehicleEligible(vehicle.id, trip.passengers));
  const distance = distanceLoading ? null : tripDistanceKm(trip, routeKm);
  const fare = estimateFare(trip, selected, routeKm);
  return <section aria-labelledby="ride-step-title">
    <h2 id="ride-step-title" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">Choose your ride</h2>
    <p className="mt-2 text-sm leading-6 text-muted">{tripTypeLabels[trip.tripType]} fares are charged per km. Exact models depend on availability.</p>
    <div aria-live="polite" className="mt-6 rounded-xl border border-line bg-warm-50 p-4">
      {distanceLoading ? <p className="flex items-center gap-2 text-sm font-extrabold text-navy-950"><LoaderCircle aria-hidden="true" size={17} className="shrink-0 animate-spin text-amber-600" />Calculating road distance…</p> : <>
      <p className="flex items-center gap-2 text-sm font-extrabold text-navy-950"><Route aria-hidden="true" size={17} className="shrink-0 text-amber-600" />{distance !== null ? `Approx. ${distance} km${trip.tripType === "round-trip" ? " (both ways)" : ""}` : "Distance confirmed by the operator"}</p>
      {fare.status === "estimated" && <p className="mt-2 flex items-center gap-2 text-lg font-extrabold text-navy-950"><IndianRupee aria-hidden="true" size={18} className="shrink-0 text-amber-600" />Estimated fare {formatInr(fare.amount.amount)}</p>}
      <p className="mt-1 text-sm leading-5 text-muted">{fare.message}</p></>}
    </div>
    <div role="radiogroup" aria-label="Vehicle category" className="mt-6 grid gap-3" onKeyDown={(event) => {
      if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="radio"]:not(:disabled)'));
      if (!options.length) return;
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : (index + (event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1) + options.length) % options.length;
      options[next].focus(); options[next].click();
    }}>{bookingVehicles.map((vehicle) => <VehicleOption key={vehicle.id} tabIndex={vehicle.id === (selected ?? eligibleVehicles[0]?.id) ? 0 : -1} vehicle={vehicle} fare={distanceLoading ? estimateFare(trip, vehicle.id, null) : estimateFare(trip, vehicle.id, routeKm)} distanceLoading={distanceLoading} selected={selected === vehicle.id} eligible={isVehicleEligible(vehicle.id, trip.passengers)} passengers={trip.passengers} onSelect={() => onSelect(vehicle.id)} />)}</div>
    {!selected && <p className="mt-3 text-sm font-bold text-danger" aria-live="polite">Choose a suitable vehicle to continue.</p>}
    <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><button type="button" onClick={onBack} className="btn border border-line bg-white text-navy-900">Back</button><button type="button" disabled={!selected || !isVehicleEligible(selected, trip.passengers)} onClick={onContinue} className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50">Continue to details</button></div>
  </section>;
}
