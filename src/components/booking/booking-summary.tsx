import { ArrowDown, CalendarDays, CarFront, MapPin, Repeat2, UserRound } from "lucide-react";
import { tripTypeLabels } from "@/config/tariff";
import { bookingVehicles } from "@/data/booking-vehicles";
import { formatTripDateTime } from "@/lib/booking/date-time";
import { describeKm, estimateFare, formatInr } from "@/lib/booking/fare";
import type { BookingDraft } from "@/types/booking";

export function BookingSummary({ draft }: { draft: BookingDraft }) {
  const vehicle = bookingVehicles.find((item) => item.id === draft.vehicleId);
  const trip = draft.trip;
  if (!trip) return null;
  const fare = estimateFare(trip, draft.vehicleId, draft.routeKm);
  return <aside aria-label="Booking summary" className="rounded-2xl border border-line bg-white p-5">
    <p className="text-xs font-extrabold uppercase tracking-[.12em] text-muted">Your trip</p>
    <div className="mt-4 flex items-start gap-3"><MapPin aria-hidden="true" className="mt-0.5 shrink-0 text-amber-600" size={18} /><div className="min-w-0"><p className="break-words text-sm font-extrabold text-navy-950">{trip.pickup}</p><ArrowDown aria-hidden="true" className="my-1 text-line" size={15} /><p className="break-words text-sm font-extrabold text-navy-950">{trip.drop}</p></div></div>
    <div className="mt-4 grid gap-2 border-t border-line pt-4 text-sm text-muted">
      <p className="flex items-center gap-2"><Repeat2 aria-hidden="true" size={16} />{tripTypeLabels[trip.tripType]}</p>
      <p className="flex items-center gap-2"><CalendarDays aria-hidden="true" size={16} />{formatTripDateTime(trip.date, trip.time)}</p>
      {trip.tripType === "round-trip" && trip.returnDate && trip.returnTime && <p className="flex items-center gap-2"><CalendarDays aria-hidden="true" size={16} />Return {formatTripDateTime(trip.returnDate, trip.returnTime)}</p>}
      {draft.passenger && <p className="flex items-center gap-2"><UserRound aria-hidden="true" size={16} />{draft.passenger.fullName} · {draft.passenger.mobile}</p>}
      {vehicle && <p className="flex items-center gap-2"><CarFront aria-hidden="true" size={16} />{vehicle.name}</p>}
    </div>
    {fare.status !== "vehicle-required" && <div className="mt-4 rounded-xl bg-warm-50 p-3">
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">{fare.status === "estimated" ? "Estimated fare" : "Fare"}</p>
      <p className="mt-1 text-sm font-extrabold text-navy-950">{fare.status === "estimated" ? formatInr(fare.amount.amount) : `₹${fare.ratePerKm}/km`}</p>
      <p className="mt-1 text-xs text-muted">{fare.status === "estimated" ? `${describeKm(fare)} × ₹${fare.ratePerKm}/km + driver bata ${formatInr(fare.driverBata)}` : `Minimum ${fare.minimumKm} km + driver bata ${formatInr(fare.driverBata)}`}</p>
    </div>}
  </aside>;
}
