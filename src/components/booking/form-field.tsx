"use client";

import { cloneElement, useId, type ReactElement, type ReactNode } from "react";
import { MapPin } from "lucide-react";

type ControlProps = { id?: string; "aria-labelledby"?: string; "aria-describedby"?: string; "aria-invalid"?: boolean; "aria-required"?: boolean };

export function BookingField({ label, error, icon: Icon, required = false, children }: { label: string; error?: string; icon: typeof MapPin; required?: boolean; children: ReactNode }) {
  const id = useId();
  return <div className="block min-w-0">
    <p className="form-label"><label id={`${id}-label`} htmlFor={id}>{label}</label>{required && <span aria-hidden="true" className="req">*</span>}</p>
    <div className="relative min-w-0">
      <Icon aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted" size={17} />
      {cloneElement(children as ReactElement<ControlProps>, { id, "aria-labelledby": `${id}-label`, "aria-describedby": error ? `${id}-error` : undefined, "aria-invalid": Boolean(error), "aria-required": required || undefined })}
    </div>
    {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-bold text-danger">{error}</p>}
  </div>;
}
