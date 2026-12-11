import Link from "next/link";
import type { Metadata } from "next";
import { MapPinOff } from "lucide-react";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() { return <main id="main-content" className="container-site grid min-h-[65vh] place-items-center py-16 text-center"><div><span className="mx-auto grid size-16 place-items-center rounded-full bg-[#fff2cc] text-amber-600"><MapPinOff size={30}/></span><p className="eyebrow mt-6">404</p><h1 className="mt-2 text-3xl font-extrabold text-navy-950">Page not found</h1><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">Find popular routes and book your ride on our homepage.</p><div className="mt-7 flex flex-col justify-center gap-3 min-[430px]:flex-row"><Link href="/#routes" className="btn btn-primary">View popular routes</Link><Link href="/#book" className="btn btn-navy">Book taxi</Link><Link href="/#home" className="btn border border-line bg-white text-navy-900">Home</Link></div></div></main>; }
