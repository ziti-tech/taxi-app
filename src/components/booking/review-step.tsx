import { AlertCircle, LoaderCircle } from "lucide-react";
import { fareExclusions, tripTypeLabels } from "@/config/tariff";
import { bookingVehicles } from "@/data/booking-vehicles";
import { formatTripDateTime } from "@/lib/booking/date-time";
import { describeFare, estimateFare } from "@/lib/booking/fare";
import type { BookingDraft } from "@/types/booking";

function ReviewSection({ title, editLabel, onEdit, children }: { title: string; editLabel: string; onEdit: () => void; children: React.ReactNode }) { return <section className="border-b border-line py-5 first:pt-0 last:border-0"><div className="flex items-center justify-between gap-4"><h3 className="font-extrabold text-navy-950">{title}</h3><button type="button" onClick={onEdit} className="rounded-lg px-2 py-1 text-sm font-extrabold text-navy-800 underline decoration-amber-500 decoration-2 underline-offset-4">Edit {editLabel}</button></div><div className="mt-3 text-sm leading-6 text-muted">{children}</div></section>; }

export function ReviewStep({ draft, submitting, submitError, onEdit, onBack, onSubmit, distanceLoading = false }: { draft: BookingDraft; submitting: boolean; submitError: string | null; distanceLoading?: boolean; onEdit: (step: "trip" | "ride" | "details") => void; onBack: () => void; onSubmit: () => void }) {
  const trip = draft.trip; const passenger = draft.passenger;
  const vehicle = bookingVehicles.find((item) => item.id === draft.vehicleId);
  if (!trip || !passenger || !vehicle) return <section aria-labelledby="review-step-title"><h2 id="review-step-title" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-navy-950">Some details are missing</h2><p className="mt-2 text-sm leading-6 text-muted">Please complete your trip, vehicle and passenger details.</p><button type="button" onClick={() => onEdit(!trip ? "trip" : !vehicle ? "ride" : "details")} className="btn btn-primary mt-6">Complete details</button></section>;
  return <section aria-labelledby="review-step-title"><h2 id="review-step-title" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">Review your request</h2><p className="mt-2 text-sm leading-6 text-muted">Nothing is confirmed yet. Check these details before sharing them with the operator on WhatsApp.</p>
    <div className="mt-7 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <ReviewSection title="Trip" editLabel="trip" onEdit={() => onEdit("trip")}><p className="font-bold text-navy-950">{trip.pickup} → {trip.drop}</p><p>{tripTypeLabels[trip.tripType]}</p><p>{formatTripDateTime(trip.date, trip.time)} · {trip.passengers} passenger{trip.passengers > 1 ? "s" : ""}</p>{trip.tripType === "round-trip" && trip.returnDate && trip.returnTime && <p>Return: {formatTripDateTime(trip.returnDate, trip.returnTime)}</p>}</ReviewSection>
      <ReviewSection title="Ride" editLabel="ride" onEdit={() => onEdit("ride")}><p className="font-bold text-navy-950">{vehicle.name}</p><p>{vehicle.exampleModels}</p><p className="font-bold text-navy-950">Fare: {distanceLoading ? "Calculating…" : describeFare(estimateFare(trip, vehicle.id, draft.routeKm))}</p><p className="text-xs">{fareExclusions}</p></ReviewSection>
      <ReviewSection title="Passenger" editLabel="passenger details" onEdit={() => onEdit("details")}><p className="font-bold text-navy-950">{passenger.fullName}</p><p>{passenger.mobile}</p>{passenger.email && <p>{passenger.email}</p>}{passenger.pickupNote && <p>Pickup note: {passenger.pickupNote}</p>}</ReviewSection>
    </div>
    <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#fff7df] p-4 text-sm leading-6 text-navy-900"><AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-amber-600" size={18} /><p>This opens WhatsApp with your trip details. Review the message and tap <strong>Send</strong> there. The operator confirms the final fare and availability before your ride is booked.</p></div>
    {submitError && <div role="alert" className="mt-4 rounded-xl border border-danger/25 bg-[#fff5f4] p-4 text-sm font-bold text-danger">{submitError} Your details are preserved; please retry.</div>}
    <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><button type="button" onClick={onBack} disabled={submitting} className="btn border border-line bg-white text-navy-900">Back</button><button type="button" onClick={onSubmit} disabled={submitting || distanceLoading} className="btn btn-primary disabled:cursor-wait disabled:opacity-65">{submitting ? <><LoaderCircle aria-hidden="true" className="animate-spin" size={18} />Preparing WhatsApp…</> : "Continue to WhatsApp"}</button></div>
  </section>;
}
