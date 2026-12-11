"use client";
import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Mail, Phone, Repeat2, Route, UserRound } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { createBookingFormSchema, type BookingFormValues } from "@/schemas/booking";
import { cn } from "@/lib/utils";
import { useBooking } from "./booking-context";
import { DateTimePickerField } from "./date-time-picker-field";
import { BookingField as Field } from "./form-field";
import { LocationField } from "./location-field";

const tabs = [{ id: "one-way", label: "One Way", icon: Route }, { id: "round-trip", label: "Round Trip", icon: Repeat2 }] as const;
const emptyForm: BookingFormValues = { tripType: "one-way", pickup: "", drop: "", date: "", time: "", returnDate: "", returnTime: "", fullName: "", mobile: "", email: "" };

/** One simple form: trip and contact details, then "Get Estimate" shows every cab with its fare. */
export function BookingWidget() {
  const { selection, startBooking } = useBooking();
  const { register, handleSubmit, control, getValues, reset, formState: { errors } } = useForm<BookingFormValues>({
    resolver: (values, context, options) => zodResolver(createBookingFormSchema())(values, context, options),
    defaultValues: { ...emptyForm, ...selection.prefill },
  });
  useEffect(() => { reset({ ...getValues(), ...selection.prefill }); }, [selection, getValues, reset]);
  const tripType = useWatch({ control, name: "tripType" });

  return <div id="book" className="card min-w-0 scroll-mt-28 overflow-visible border-white/70 bg-white shadow-[0_24px_70px_rgba(0,9,20,.28)]">
    <form onSubmit={handleSubmit(startBooking)} noValidate className="p-4 sm:p-6" aria-labelledby="booking-widget-title">
      <h2 id="booking-widget-title" tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-navy-950">Book Your Taxi</h2>
      <p className="mt-1 text-sm text-muted">One way and round trip fares in a few quick steps.</p>

      <fieldset className="mt-4 min-w-0"><legend className="sr-only">Trip type</legend>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f1f4f6] p-1">{tabs.map(({ id, label, icon: Icon }) => <label key={id} className={cn("flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-bold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2563eb]", tripType === id ? "bg-navy-900 text-white shadow-sm" : "text-muted hover:text-navy-950")}><input type="radio" value={id} className="sr-only" {...register("tripType")} /><Icon aria-hidden="true" size={16} />{label}</label>)}</div>
      </fieldset>

      <div className="mt-4 grid min-w-0 grid-cols-2 gap-x-3 gap-y-3.5">
        <Controller name="pickup" control={control} render={({ field }) => <LocationField label="Pickup location" placeholder="Pickup" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.pickup?.message} allowCurrentLocation />} />
        <Controller name="drop" control={control} render={({ field }) => <LocationField label="Drop location" placeholder="Drop" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.drop?.message} menuAlign="right" />} />
        <Controller name="date" control={control} render={({ field }) => <DateTimePickerField mode="date" label="Pickup date" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.date?.message} />} />
        <Controller name="time" control={control} render={({ field }) => <DateTimePickerField mode="time" label="Pickup time" value={field.value} onChange={field.onChange} inputRef={field.ref} error={errors.time?.message} />} />
        {tripType === "round-trip" && <>
          <Controller name="returnDate" control={control} render={({ field }) => <DateTimePickerField mode="date" label="Return date" value={field.value ?? ""} onChange={field.onChange} inputRef={field.ref} error={errors.returnDate?.message} />} />
          <Controller name="returnTime" control={control} render={({ field }) => <DateTimePickerField mode="time" label="Return time" value={field.value ?? ""} onChange={field.onChange} inputRef={field.ref} error={errors.returnTime?.message} />} />
        </>}
        <Field label="Mobile number" icon={Phone} error={errors.mobile?.message} required><input className={cn("field", errors.mobile && "field-error")} type="tel" inputMode="tel" autoComplete="tel" maxLength={16} placeholder="Mobile number" {...register("mobile")} /></Field>
        <Field label="Full name" icon={UserRound} error={errors.fullName?.message} required><input className={cn("field", errors.fullName && "field-error")} autoComplete="name" maxLength={80} placeholder="Full name" {...register("fullName")} /></Field>
        <div className="col-span-2"><Field label="Email (optional)" icon={Mail} error={errors.email?.message}><input className={cn("field", errors.email && "field-error")} type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" {...register("email")} /></Field></div>
      </div>

      <button type="submit" className="btn btn-navy mt-5 w-full">Get Estimate <ArrowRight aria-hidden="true" size={18} /></button>
    </form>
  </div>;
}
