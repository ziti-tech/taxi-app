import { CalendarCheck, ShieldCheck, BadgeIndianRupee, Handshake } from "lucide-react";
export const navigation = [
  { label: "Home", href: "/#home" }, { label: "Book Taxi", href: "/#book" },
  { label: "Routes", href: "/#routes" }, { label: "Our Fleet", href: "/#fleet" }, { label: "Contact", href: "/#contact" },
] as const;
export const trustItems = [
  { title: "Safe & Secure", note: "Safety-focused travel experience", icon: ShieldCheck }, { title: "Trusted Service", note: "Dependable local taxi service", icon: Handshake },
  { title: "Affordable Fares", note: "Simple per-km pricing", icon: BadgeIndianRupee }, { title: "Easy Booking", note: "Simple phone and online booking", icon: CalendarCheck },
] as const;
export const routes = ["Chennai", "Pondicherry", "Chennai Airport", "Bangalore", "Trichy", "Madurai"] as const;
