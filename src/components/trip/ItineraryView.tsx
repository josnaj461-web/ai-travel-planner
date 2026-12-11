"use client";

import { useState } from "react";
import {
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  RefreshCw,
  Utensils,
} from "lucide-react";
import { formatCurrency } from "@/lib/budget";
import type { CurrencyCode, DayPlan, VerifiedPlace } from "@/types/trip";

interface ItineraryViewProps {
  itinerary: DayPlan[];
  places: VerifiedPlace[];
  currency: CurrencyCode;
  regeneratingDay: number | null;
  onRegenerateDay: (dayNumber: number) => void;
}

const SLOT_BADGE_STYLES: Record<string, string> = {
  Morning: "bg-amber-50 text-amber-800 border-amber-200",
  Afternoon: "bg-sky-50 text-sky-800 border-sky-200",
  Evening: "bg-indigo-50 text-indigo-800 border-indigo-200",
};

export function ItineraryView({
  itinerary,
  places,
  currency,
  regeneratingDay,
  onRegenerateDay,
}: ItineraryViewProps) {
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");

  const visibleDays =
    selectedDay === "all"
      ? itinerary
      : itinerary.filter((d) => d.dayNumber === selectedDay);

  const placeMap = new Map(places.map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      {/* Day filter pills */}
      <div className="no-print flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedDay("all")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
            selectedDay === "all"
              ? "bg-navy-900 text-white"
              : "border border-navy-900/15 bg-white text-navy-800 hover:bg-sand-100"
          }`}
        >
          All {itinerary.length} Days
        </button>
        {itinerary.map((day) => (
          <button
            key={day.dayNumber}
            type="button"
            onClick={() => setSelectedDay(day.dayNumber)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              selectedDay === day.dayNumber
                ? "bg-brand-600 text-white"
                : "border border-navy-900/15 bg-white text-navy-800 hover:bg-sand-100"
            }`}
          >
            Day {day.dayNumber}
          </button>
        ))}
      </div>

      {/* Day cards */}
      <div className="space-y-6">
        {visibleDays.map((day) => {
          const isDayRegenerating = regeneratingDay === day.dayNumber;
          return (
            <section
              key={day.dayNumber}
              className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-card"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-navy-900/10 bg-sand-50 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-bold text-white">
                      Day {day.dayNumber}
                    </span>
                    <span className="text-xs font-medium text-navy-700/75">
                      {day.date}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                      <MapPin className="h-3 w-3" />
                      {day.areaFocus}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-navy-900">
                    {day.theme}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-xl border border-navy-900/10 bg-white px-3.5 py-2 text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-navy-700/60">
                      Est. Activities Cost
                    </p>
                    <p className="text-sm font-bold text-navy-900">
                      {formatCurrency(day.estimatedDayCost, currency)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={regeneratingDay !== null}
                    onClick={() => onRegenerateDay(day.dayNumber)}
                    className="no-print inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-xs font-semibold text-navy-800 transition-colors hover:bg-navy-900 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        isDayRegenerating ? "animate-spin" : ""
                      }`}
                    />
                    <span>
                      {isDayRegenerating
                        ? "Regenerating..."
                        : `Regenerate Day ${day.dayNumber}`}
                    </span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-navy-900/10 px-5 py-2 sm:px-6">
                {day.stops.map((stop, idx) => {
                  const linkedPlace = stop.placeId
                    ? placeMap.get(stop.placeId)
                    : undefined;

                  return (
                    <div key={stop.id} className="py-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                SLOT_BADGE_STYLES[stop.timeSlot] ||
                                "bg-slate-100 text-slate-700 border-slate-200"
                              }`}
                            >
                              {stop.timeSlot}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-navy-700/75">
                              <Clock className="h-3.5 w-3.5" />
                              {stop.estimatedDuration}
                            </span>
                            {linkedPlace?.source === "google_places" && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Verified on Google Places
                              </span>
                            )}
                          </div>

                          <h4 className="text-base font-bold text-navy-900">
                            {idx + 1}. {stop.title} —{" "}
                            <span className="text-brand-700">
                              {stop.placeName}
                            </span>
                          </h4>
                          <p className="text-sm leading-relaxed text-navy-700/85">
                            {stop.description}
                          </p>

                          {linkedPlace?.address && (
                            <p className="text-xs text-navy-700/70">
                              Address: {linkedPlace.address}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <span className="rounded-lg bg-sand-100 px-3 py-1 text-xs font-bold text-navy-900">
                            Est. {formatCurrency(stop.estimatedCost, currency)}
                          </span>
                          {linkedPlace?.googleMapsUri && (
                            <a
                              href={linkedPlace.googleMapsUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                            >
                              <span>Maps</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      {stop.travelToNext && (
                        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-navy-900/10 bg-sand-50 px-3 py-1.5 text-xs text-navy-800">
                          <Navigation className="h-3.5 w-3.5 text-brand-600" />
                          <span>
                            Travel to next stop:{" "}
                            <strong>{stop.travelToNext.durationText}</strong>
                            {stop.travelToNext.distanceText
                              ? ` (${stop.travelToNext.distanceText})`
                              : ""}
                          </span>
                          {stop.travelToNext.source === "google_routes" && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              Google Routes
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {day.recommendedRestaurants.length > 0 && (
                <div className="border-t border-navy-900/10 bg-brand-50/40 px-5 py-3.5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-navy-900">
                      <Utensils className="h-3.5 w-3.5 text-brand-600" />
                      Recommended Dining:
                    </span>
                    {day.recommendedRestaurants.map((restaurant) => (
                      <span
                        key={restaurant}
                        className="rounded-full border border-brand-500/25 bg-white px-3 py-1 font-medium text-navy-800"
                      >
                        {restaurant}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
