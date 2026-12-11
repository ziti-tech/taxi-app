import { z } from "zod";
import { bookingConfig } from "@/config/booking";
import { isAfterLocalDateTime, isPastLocalDateTime, isValidDateString } from "@/lib/booking/date-time";
import { normalizeIndianMobile } from "@/lib/booking/phone";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const normalizeLocation = (value: string) => value.trim().toLocaleLowerCase("en-IN").replace(/\s+/g, " ");

const tripShape = {
  tripType: z.enum(["one-way", "round-trip"]),
  pickup: z.string().trim().min(2, "Enter a pickup location").max(120, "Keep the pickup under 120 characters"),
  drop: z.string().trim().min(2, "Enter a drop location").max(120, "Keep the destination under 120 characters"),
  date: z.string().refine(isValidDateString, "Choose a pickup date"),
  time: z.string().regex(timePattern, "Choose a pickup time"),
  returnDate: z.string().optional(),
  returnTime: z.string().optional(),
};

const passengerShape = {
  fullName: z.string().trim().min(2, "Enter your full name").max(80, "Keep the name under 80 characters"),
  mobile: z.string().refine((value) => normalizeIndianMobile(value) !== null, "Enter a valid 10-digit mobile number"),
  email: z.union([z.literal(""), z.email("Enter a valid email address")]).optional(),
};

type TripValues = { tripType: "one-way" | "round-trip"; pickup: string; drop: string; date: string; time: string; returnDate?: string; returnTime?: string };

function checkTrip(value: TripValues, ctx: z.RefinementCtx, now: Date) {
  if (normalizeLocation(value.pickup) === normalizeLocation(value.drop)) ctx.addIssue({ code: "custom", path: ["drop"], message: "Pickup and drop must be different" });
  if (value.date && value.time && isPastLocalDateTime(value.date, value.time, now, bookingConfig.timeZone)) ctx.addIssue({ code: "custom", path: ["date"], message: "Pickup must be in the future" });
  if (value.tripType === "round-trip") {
    if (!value.returnDate || !isValidDateString(value.returnDate)) ctx.addIssue({ code: "custom", path: ["returnDate"], message: "Choose a return date" });
    if (!value.returnTime || !timePattern.test(value.returnTime)) ctx.addIssue({ code: "custom", path: ["returnTime"], message: "Choose a return time" });
    if (value.returnDate && value.returnTime && !isAfterLocalDateTime(value.returnDate, value.returnTime, value.date, value.time)) ctx.addIssue({ code: "custom", path: ["returnDate"], message: "Return must be after pickup" });
  }
}

export function createTripSchema(now = new Date()) { return z.object(tripShape).superRefine((value, ctx) => checkTrip(value, ctx, now)); }
export const passengerSchema = z.object(passengerShape);

/** The single booking form: trip details and contact details together. */
export function createBookingFormSchema(now = new Date()) { return z.object({ ...tripShape, ...passengerShape }).superRefine((value, ctx) => checkTrip(value, ctx, now)); }

export type TripFormValues = z.infer<ReturnType<typeof createTripSchema>>;
export type PassengerFormValues = z.infer<typeof passengerSchema>;
export type BookingFormValues = z.infer<ReturnType<typeof createBookingFormSchema>>;
