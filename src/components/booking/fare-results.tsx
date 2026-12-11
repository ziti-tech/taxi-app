"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, LoaderCircle, Luggage, Pencil, UsersRound } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { fareExclusions, minimumKm, tripTypeLabels } from "@/config/tariff";
import { siteConfig } from "@/config/site";
import { bookingVehicles } from "@/data/booking-vehicles";
import { formatTripDateTime } from "@/lib/booking/date-time";
import { estimateFare, formatInr, tripDistanceKm } from "@/lib/booking/fare";
import { resolveRouteKm } from "@/lib/booking/geo";
import { createWhatsAppHandoff, type WhatsAppHandoff } from "@/lib/booking/whatsapp-handoff";
import { cn } from "@/lib/utils";
import type { BookingDraft } from "@/types/booking";
import type { BookingRequest } from "./booking-context";
import { ConfirmationStep } from "./confirmation-step";

/** The estimate screen: every cab with its fare, and a Book button that hands the booking to WhatsApp. */
export function FareResults({ request, onEdit }: { request: BookingRequest; onEdit: () => void }) {
  const { trip, passenger } = request;
  const [routeKm, setRouteKm] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [booked, setBooked] = useState<{ draft: BookingDraft; handoff: WhatsAppHandoff } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    resolveRouteKm(trip.pickup, trip.drop, controller.signal)
      .then((km) => { if (!controller.signal.aborted) { setRouteKm(km); setLoading(false); } })
      .catch(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [trip.pickup, trip.drop]);
  useEffect(() => { if (!booked) headingRef.current?.focus({ preventScroll: true }); }, [booked]);

  function book(vehicleId: string) {
    setError(null);
    const draft: BookingDraft = { trip, passenger, vehicleId, routeKm };
    try {
      const handoff = createWhatsAppHandoff(draft, siteConfig.whatsapp);
      setBooked({ draft, handoff });
      // User-initiated navigation only. WhatsApp requires the user to review and tap Send.
      window.open(handoff.url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Please check your trip details. If the pickup time has passed, edit the trip and try again.");
    }
  }

  if (booked) return <div className="container-site py-8 md:py-12"><div className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-8"><ConfirmationStep draft={booked.draft} result={booked.handoff} onNewBooking={onEdit} onEdit={() => setBooked(null)} /></div></div>;

  const distance = loading ? null : tripDistanceKm(trip, routeKm);
  return <div className="container-site py-8 md:py-12">
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0">
        <h2 ref={headingRef} tabIndex={-1} className="outline-none text-2xl font-extrabold tracking-tight text-navy-950">Choose your cab</h2>
        <p className="mt-1 break-words text-sm font-bold text-navy-900">{trip.pickup} → {trip.drop}</p>
        <p className="mt-0.5 text-sm text-muted">{tripTypeLabels[trip.tripType]} · {formatTripDateTime(trip.date, trip.time)}{trip.tripType === "round-trip" && trip.returnDate && trip.returnTime ? ` – return ${formatTripDateTime(trip.returnDate, trip.returnTime)}` : ""}</p>
        <p aria-live="polite" className="mt-1 text-sm font-bold text-navy-950">{loading ? <span className="inline-flex items-center gap-1.5"><LoaderCircle aria-hidden="true" className="animate-spin" size={15} />Calculating road distance…</span> : distance !== null ? `Approx. ${distance} km${trip.tripType === "round-trip" ? " (both ways)" : ""}` : "Distance confirmed by the operator"}</p>
      </div>
      <button type="button" onClick={onEdit} className="btn shrink-0 border border-line bg-white text-navy-900"><Pencil aria-hidden="true" size={16} />Edit trip</button>
    </div>

    <div className="mt-5 grid gap-4 md:grid-cols-3">{bookingVehicles.map((vehicle) => {
      const fare = estimateFare(trip, vehicle.id, routeKm);
      const preferred = request.vehicleId === vehicle.id;
      return <article key={vehicle.id} aria-labelledby={`cab-${vehicle.id}`} className={cn("flex flex-col rounded-2xl border-2 bg-white p-4 sm:p-5", preferred ? "border-amber-500" : "border-line")}>
        <div className="relative -mx-2 -mt-2 mb-3 aspect-[16/9] overflow-hidden rounded-xl bg-[#edf1f4] sm:-mx-3 sm:-mt-3"><Image src={vehicle.photo.src} alt={vehicle.photo.alt} fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" /></div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><h3 id={`cab-${vehicle.id}`} className="text-lg font-extrabold text-navy-950">{vehicle.name}</h3><p className="text-xs text-muted">{vehicle.exampleModels}</p></div>
          {preferred && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff3cf] px-2 py-1 text-[11px] font-extrabold text-navy-900"><Check aria-hidden="true" size={13} />Your pick</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold text-muted"><span className="flex items-center gap-1"><UsersRound aria-hidden="true" size={14} />{vehicle.passengers} seats</span><span className="flex items-center gap-1"><Luggage aria-hidden="true" size={14} />{vehicle.luggage} bags</span><span>AC</span></div>
        <div className="mt-4 flex-1 rounded-xl bg-warm-50 p-3">
          {loading ? <p className="h-14 animate-pulse rounded-lg bg-line/60" aria-hidden="true" /> : fare.status === "estimated" ? <>
            <p className="text-2xl font-extrabold text-navy-950">{formatInr(fare.amount.amount)}</p>
            <p className="mt-1 text-xs leading-5 text-muted">{fare.billedKm} km × ₹{fare.ratePerKm}/km = {formatInr(fare.kmCharge)}<br />+ Driver bata {formatInr(fare.driverBata)}</p>{fare.billedKm > fare.distanceKm && <p className="mt-1 text-xs font-bold text-navy-900">Minimum {fare.minimumKm} km {trip.tripType === "round-trip" ? "for round trips" : "for one way"}</p>}
          </> : fare.status === "rate-only" ? <>
            <p className="text-2xl font-extrabold text-navy-950">₹{fare.ratePerKm}<span className="text-sm font-bold text-muted">/km</span></p>
            <p className="mt-1 text-xs leading-5 text-muted">Minimum {fare.minimumKm} km + driver bata {formatInr(fare.driverBata)}. Distance confirmed on call.</p>
          </> : null}
        </div>
        <button type="button" onClick={() => book(vehicle.id)} disabled={loading} className="btn btn-primary mt-4 w-full disabled:cursor-wait disabled:opacity-60"><FaWhatsapp aria-hidden="true" size={18} />Book {vehicle.name}</button>
      </article>;
    })}</div>

    {error && <p role="alert" className="mt-4 rounded-xl border border-danger/25 bg-[#fff5f4] p-4 text-sm font-bold text-danger">{error}</p>}
    <p className="mt-4 text-xs leading-5 text-muted">{fareExclusions} Minimum {minimumKm["one-way"]} km for one way and {minimumKm["round-trip"]} km for round trips. Final km confirmed by the operator. Booking opens WhatsApp with your trip details. Tap <strong>Send</strong> there to confirm with us.</p>
  </div>;
}
