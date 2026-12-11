"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useBooking } from "./booking-context";

const FareResults = dynamic(() => import("./fare-results").then((module) => module.FareResults), {
  loading: () => <div className="container-site py-12" role="status">Getting your estimate…</div>,
});

export function InlineBookingFlow() {
  const { request, closeBooking } = useBooking();
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (request) panelRef.current?.scrollIntoView({ block: "start" });
  }, [request]);

  function returnToForm() {
    closeBooking();
    requestAnimationFrame(() => {
      document.getElementById("book")?.scrollIntoView({ block: "start" });
      document.getElementById("booking-widget-title")?.focus({ preventScroll: true });
    });
  }

  if (!request) return null;

  return (
    <section id="booking-details" ref={panelRef} aria-label="Fare estimate" className="scroll-mt-24 border-b border-line bg-warm-50">
      <FareResults key={request.revision} request={request} onEdit={returnToForm} />
    </section>
  );
}
