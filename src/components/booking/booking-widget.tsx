"use client";
import { BookingField as Field } from "./form-field";
import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Repeat2, Route, Search, UsersRound } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { createTripSchema, type TripFormValues } from "@/schemas/booking";
import { cn } from "@/lib/utils";
import { DateTimePickerField } from "./date-time-picker-field";
import { LocationField } from "./location-field";
import { useBooking } from "./booking-context";
const tabs = [{ id: "one-way", label: "One way drop", icon: Route }, { id: "round-trip", label: "Round trip", icon: Repeat2 }] as const;

export function BookingWidget() {
  const { selection, startBooking } = useBooking();
  const { register, handleSubmit, control, getValues, reset, setValue, formState: { errors } } = useForm<TripFormValues>({ resolver: (values, context, options) => zodResolver(createTripSchema())(values, context, options), defaultValues: { tripType: "one-way", pickup: "", drop: "", date: "", time: "", returnDate: "", returnTime: "", passengers: 1, ...selection.prefill } });
  useEffect(() => { reset({ ...getValues(), ...selection.prefill }); }, [selection, getValues, reset]);
  const tripType = useWatch({ control, name: "tripType" });
  const submit = (values: TripFormValues) => startBooking(values);
  const swap = () => { const pickup = getValues("pickup"); const drop = getValues("drop"); setValue("pickup", drop, { shouldValidate: true }); setValue("drop", pickup, { shouldValidate: true }); };
  return <div id="book" className="card min-w-0 scroll-mt-28 overflow-visible border-white/70 bg-[#fffefa] shadow-[0_24px_70px_rgba(0,9,20,.28)]">
    <div className="rounded-t-[1.25rem] border-b border-line bg-[#fffefa] px-4 py-4 sm:px-6 sm:py-5"><div className="flex items-center justify-between gap-3"><div><h2 id="booking-widget-title" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-navy-950">Book Your Ride</h2><p className="mt-1 text-sm font-semibold text-muted">Simple. Transparent. Reliable.</p></div><span className="hidden rounded-full bg-[#fff3cf] px-3 py-1.5 text-xs font-bold text-navy-900 sm:block">No account needed</span></div></div>
    <form onSubmit={handleSubmit(submit)} noValidate className="bg-white p-4 sm:p-6">
      <fieldset className="min-w-0"><legend className="sr-only">Choose trip type</legend><div className="relative grid min-w-0 grid-cols-2 gap-1 rounded-xl bg-[#f1f4f6] p-1"><span aria-hidden="true" className="absolute bottom-1 left-1 top-1 w-[calc((100%-.75rem)/2)] rounded-lg bg-navy-900 shadow-sm transition-transform duration-300 ease-out" style={{ transform: `translateX(calc(${tabs.findIndex((tab) => tab.id === tripType) * 100}% + ${tabs.findIndex((tab) => tab.id === tripType) * 4}px))` }}/>{tabs.map(({ id, label, icon: Icon }) => <label key={id} className={cn("has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2563eb] relative z-10 flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 text-center text-[11px] leading-tight font-extrabold transition-colors duration-300 min-[360px]:flex-row min-[360px]:gap-1 min-[360px]:text-xs sm:text-sm", tripType === id ? "text-white" : "text-muted hover:text-navy-950")}><input type="radio" value={id} className="peer sr-only" {...register("tripType")} /><Icon size={16} className="shrink-0 transition-transform duration-300" />{label}</label>)}</div></fieldset>
      <div className="relative mt-5 grid gap-4">
        <Controller name="pickup" control={control} render={({ field }) => <LocationField label="Pickup location" placeholder="Enter pickup area or landmark" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.pickup?.message} allowCurrentLocation />} />
        <span className="-my-3 flex h-6 items-center justify-end pr-3"><button type="button" onClick={swap} className="z-20 grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white text-navy-900 shadow-md transition-transform hover:rotate-180" aria-label="Swap pickup and drop locations"><Repeat2 size={17} className="rotate-90" /></button></span>
        <Controller name="drop" control={control} render={({ field }) => <LocationField label="Drop location" placeholder="Enter destination" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.drop?.message} />} />
      </div>
      <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2"><Controller name="date" control={control} render={({ field }) => <DateTimePickerField mode="date" label="Pickup date" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.date?.message}/>}/><Controller name="time" control={control} render={({ field }) => <DateTimePickerField mode="time" label="Pickup time" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.time?.message}/>} /></div>
      {tripType === "round-trip" && <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2"><Controller name="returnDate" control={control} render={({ field }) => <DateTimePickerField mode="date" label="Return date" value={field.value ?? ""} onChange={field.onChange} inputRef={field.ref} error={errors.returnDate?.message}/>}/><Controller name="returnTime" control={control} render={({ field }) => <DateTimePickerField mode="time" label="Return time" value={field.value ?? ""} onChange={field.onChange} inputRef={field.ref} error={errors.returnTime?.message}/>} /></div>}
      <div className="mt-4"><Field label="Passengers" icon={UsersRound} error={errors.passengers?.message}><select className="field appearance-none" {...register("passengers", { valueAsNumber: true })}>{[1,2,3,4,5,6,7].map((n) => <option key={n} value={n}>{n} passenger{n > 1 ? "s" : ""}</option>)}</select></Field></div>
      <button type="submit" className="btn btn-navy mt-5 w-full"><Search size={19} /> Check fare</button>
    </form>
  </div>;
}
