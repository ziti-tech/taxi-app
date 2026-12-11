import { CarFront, Check, Luggage, UsersRound } from "lucide-react";
import { formatInr } from "@/lib/booking/fare";
import type { FareEstimate, Vehicle } from "@/types/booking";
import { cn } from "@/lib/utils";

export function VehicleOption({ vehicle, fare, distanceLoading = false, selected, eligible, passengers, onSelect, tabIndex }: { vehicle: Vehicle; fare: FareEstimate; distanceLoading?: boolean; selected: boolean; eligible: boolean; passengers: number; onSelect: () => void; tabIndex: number }) {
  const rate = fare.status === "vehicle-required" ? null : fare.ratePerKm;
  return <button type="button" role="radio" aria-label={vehicle.name} tabIndex={tabIndex} aria-checked={selected} disabled={!eligible} onClick={onSelect} className={cn("relative w-full rounded-2xl border-2 p-4 text-left transition-colors", selected ? "border-amber-500 bg-[#fffaf0]" : "border-line bg-white hover:border-navy-800", !eligible && "cursor-not-allowed bg-[#f5f7f8] opacity-70")}>
    <div className="flex gap-4">
      <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#edf1f4] text-navy-800"><CarFront aria-hidden="true" size={30} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><h3 className="font-extrabold text-navy-950">{vehicle.name}</h3><p className="mt-1 text-xs text-muted">Example: {vehicle.exampleModels}</p></div>
          <div className="flex shrink-0 items-start gap-2">
            {rate !== null && <div className="text-right"><p className="text-base font-extrabold text-navy-950">₹{rate}<span className="text-xs font-bold text-muted">/km</span></p>{!distanceLoading && fare.status === "estimated" && <p className="text-xs font-bold text-muted">≈ {formatInr(fare.amount.amount)}</p>}</div>}
            {selected && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-white" aria-hidden="true"><Check size={16} /></span>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-muted"><span className="flex items-center gap-1.5"><UsersRound aria-hidden="true" size={15} />{vehicle.passengers} seats</span><span className="flex items-center gap-1.5"><Luggage aria-hidden="true" size={15} />{vehicle.luggage} bags</span><span>AC</span></div>
        {!eligible && <p className="mt-3 text-xs font-extrabold text-danger">Not suitable for {passengers} passengers</p>}
      </div>
    </div>
  </button>;
}
