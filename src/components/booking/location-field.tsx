"use client";
import { useEffect, useId, useRef, useState, type Ref } from "react";
import { LoaderCircle, LocateFixed, MapPin } from "lucide-react";
import { rememberPlace, reverseGeocode, searchKnownPlaces, searchPlaces } from "@/lib/booking/geo";
import type { LocationSuggestion } from "@/lib/booking/location-provider";
import { cn } from "@/lib/utils";

const debounceMs = 350;
const minRemoteQueryLength = 3;

function merge(local: LocationSuggestion[], remote: LocationSuggestion[]) {
  const seen = new Set(local.map((item) => item.label.toLocaleLowerCase("en-IN")));
  return [...local, ...remote.filter((item) => !seen.has(item.label.toLocaleLowerCase("en-IN")))].slice(0, 8);
}

/**
 * Pickup or drop input with suggestions: popular places instantly, then addresses and
 * landmarks from OpenStreetMap. Customers can always keep their own typed text.
 */
export function LocationField({ label, value, onChange, error, placeholder, inputRef, allowCurrentLocation = false, menuAlign = "left" }: { label: string; value: string; onChange: (value: string) => void; error?: string; placeholder: string; inputRef?: Ref<HTMLInputElement>; allowCurrentLocation?: boolean; menuAlign?: "left" | "right" }) {
  const id = useId();
  const listId = `${id}-listbox`;
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout> | null; controller: AbortController | null }>({ timer: null, controller: null });
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelSearch() {
    if (pending.current.timer) clearTimeout(pending.current.timer);
    pending.current.controller?.abort();
    pending.current = { timer: null, controller: null };
  }
  useEffect(() => () => { cancelSearch(); if (blurTimer.current) clearTimeout(blurTimer.current); }, []);

  function search(query: string) {
    cancelSearch();
    const local = searchKnownPlaces(query);
    setSuggestions(local); setActive(-1); setSearchFailed(false);
    if (query.trim().length < minRemoteQueryLength) { setLoading(false); return; }
    setLoading(true);
    pending.current.timer = setTimeout(() => {
      const controller = new AbortController();
      pending.current.controller = controller;
      searchPlaces(query, controller.signal).then((remote) => {
        if (!controller.signal.aborted) { setSuggestions(merge(local, remote)); setLoading(false); }
      }).catch(() => {
        if (!controller.signal.aborted) { setSearchFailed(true); setLoading(false); }
      });
    }, debounceMs);
  }

  function choose(suggestion: LocationSuggestion) {
    cancelSearch();
    if (suggestion.point) rememberPlace(suggestion.label, suggestion.point);
    onChange(suggestion.label); setOpen(false); setActive(-1); setLoading(false);
  }

  function useCurrentLocation() {
    setLocateError(null);
    if (!("geolocation" in navigator)) { setLocateError("Location is not available on this device. Please type your pickup."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const point = { lat: coords.latitude, lon: coords.longitude };
      try {
        const place = await reverseGeocode(point);
        const labelText = place?.label ?? `Current location (${point.lat.toFixed(5)}, ${point.lon.toFixed(5)})`;
        rememberPlace(labelText, point);
        onChange(labelText);
      } catch {
        setLocateError("Couldn’t find your address. Please type your pickup.");
      } finally { setLocating(false); }
    }, () => { setLocating(false); setLocateError("Location permission was not given. Please type your pickup."); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }

  const visible = open && value.trim().length > 0;
  const showLoadingRow = loading && suggestions.length === 0;
  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); setActive(-1); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); setOpen(true);
      setActive((index) => suggestions.length ? event.key === "ArrowDown" ? Math.min(index + 1, suggestions.length - 1) : Math.max(index - 1, 0) : -1);
    }
    if (event.key === "Enter" && visible && active >= 0 && suggestions[active]) { event.preventDefault(); choose(suggestions[active]); }
  }
  const hint = error ? `${id}-error` : locateError ? `${id}-locate-error` : undefined;

  return <div className="relative min-w-0">
    <p className="form-label"><label id={`${id}-label`} htmlFor={id}>{label}</label><span aria-hidden="true" className="req">*</span></p>
    <div className="relative"><MapPin aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted" size={17} />
      <input ref={inputRef} id={id} role="combobox" aria-labelledby={`${id}-label`} aria-expanded={visible} aria-controls={visible ? listId : undefined} aria-autocomplete="list" aria-activedescendant={visible && active >= 0 && suggestions[active] ? `${id}-option-${active}` : undefined} aria-invalid={Boolean(error)} aria-describedby={hint} value={value} onChange={(event) => { onChange(event.target.value); setOpen(true); search(event.target.value); }} onFocus={() => { if (blurTimer.current) clearTimeout(blurTimer.current); setOpen(true); if (value.trim()) search(value); }} onBlur={() => { blurTimer.current = setTimeout(() => { setOpen(false); cancelSearch(); setLoading(false); }, 120); }} onKeyDown={onKeyDown} aria-required="true" className={cn("field", allowCurrentLocation && "field-with-action", error && "field-error")} placeholder={placeholder} maxLength={120} autoComplete="off" />
      {allowCurrentLocation && <button type="button" onClick={useCurrentLocation} disabled={locating} title="Use my current location" aria-label={locating ? "Finding your location" : "Use my current location"} className="absolute right-1 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-navy-800 hover:bg-warm-50 disabled:opacity-60">{locating ? <LoaderCircle aria-hidden="true" className="animate-spin" size={17} /> : <LocateFixed aria-hidden="true" size={17} />}</button>}
    </div>
    {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-bold text-danger">{error}</p>}
    {!error && locateError && <p id={`${id}-locate-error`} role="status" className="mt-1 text-xs font-bold text-danger">{locateError}</p>}
    {visible && <div className={cn("absolute top-full z-30 mt-2 w-[calc(200%+.75rem)] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-xl", menuAlign === "right" ? "right-0" : "left-0")}>
      <div id={listId} role="listbox" aria-label={`${label} suggestions`} className="max-h-72 overflow-y-auto p-1.5">
        {suggestions.map((suggestion, index) => <button id={`${id}-option-${index}`} role="option" aria-selected={active === index} tabIndex={-1} type="button" key={suggestion.id} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(suggestion)} className={cn("flex min-h-11 w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left", active === index ? "bg-[#fff2cc]" : "hover:bg-warm-50")}>
          <MapPin aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <span className="min-w-0"><span className="block truncate text-sm font-bold text-navy-950">{suggestion.label.split(",")[0]}</span>{suggestion.detail && <span className="block truncate text-xs text-muted">{suggestion.detail}</span>}</span>
        </button>)}
        {showLoadingRow && <p role="option" aria-disabled="true" aria-selected="false" className="flex items-center gap-2 px-3 py-3 text-sm text-muted"><LoaderCircle aria-hidden="true" className="animate-spin" size={16} />Searching places…</p>}
        {!loading && !suggestions.length && <p role="option" aria-disabled="true" aria-selected="false" className="px-3 py-3 text-sm text-muted">{searchFailed ? "Suggestions unavailable. Enter your full address or landmark." : value.trim().length < minRemoteQueryLength ? "Keep typing to search places." : "No matches. You can keep your typed address."}</p>}
      </div>
      <p className="flex items-center justify-between gap-2 border-t border-line bg-warm-50 px-3 py-1.5 text-[10px] text-muted">{loading && suggestions.length > 0 ? <span className="flex items-center gap-1"><LoaderCircle aria-hidden="true" className="animate-spin" size={11} />Searching…</span> : <span />}<span>Map data © OpenStreetMap contributors</span></p>
    </div>}
  </div>;
}
