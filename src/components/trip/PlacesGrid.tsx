"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  Star,
} from "lucide-react";
import { formatCurrency } from "@/lib/budget";
import type { CurrencyCode, PlaceCategory, VerifiedPlace } from "@/types/trip";

interface PlacesGridProps {
  places: VerifiedPlace[];
  destination: string;
  currency: CurrencyCode;
  googlePlacesActive: boolean;
  onAddPlaces: (newPlaces: VerifiedPlace[]) => void;
}

const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  attraction: "Attraction",
  restaurant: "Restaurant / Cafe",
  hidden_gem: "Hidden Gem",
};

export function PlacesGrid({
  places,
  destination,
  currency,
  googlePlacesActive,
  onAddPlaces,
}: PlacesGridProps) {
  const [filter, setFilter] = useState<"all" | PlaceCategory>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [liveQuery, setLiveQuery] = useState("");
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const filtered = places.filter((p) => {
    const matchesCategory = filter === "all" || p.category === filter;
    const matchesText =
      !searchTerm.trim() ||
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.address?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    return matchesCategory && matchesText;
  });

  async function handleLivePlaceLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!liveQuery.trim()) return;
    setIsSearchingLive(true);
    setLiveError(null);

    try {
      const res = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `${liveQuery.trim()} in ${destination}`,
          category: filter === "all" ? "attraction" : filter,
          limit: 4,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Live lookup failed.");
      }
      if (Array.isArray(data.places) && data.places.length > 0) {
        onAddPlaces(data.places);
        setLiveQuery("");
      } else {
        setLiveError("No matching verified places found for that query.");
      }
    } catch (err) {
      setLiveError(
        err instanceof Error ? err.message : "Could not search Google Places."
      );
    } finally {
      setIsSearchingLive(false);
    }
  }

  return (
    <div className="space-y-6">
      {!googlePlacesActive && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                Google Places verification is currently inactive
              </p>
              <p className="mt-1 text-xs sm:text-sm text-amber-800">
                Cards below show AI-recommended spots only. Live ratings,
                addresses, photos, and opening hours are marked as unavailable
                until <code className="font-mono">GOOGLE_MAPS_API_KEY</code> is
                configured with Places API (New) enabled.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter & search controls */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-navy-900/10 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All Places"],
              ["attraction", "Attractions"],
              ["restaurant", "Restaurants & Cafes"],
              ["hidden_gem", "Hidden Gems"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === key
                  ? "bg-navy-900 text-white"
                  : "bg-sand-100 text-navy-800 hover:bg-sand-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-700/50" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter listed places..."
            className="w-full rounded-xl border border-navy-900/15 bg-sand-50 py-2 pl-9 pr-3 text-xs text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Optional live lookup bar */}
      <form
        onSubmit={handleLivePlaceLookup}
        className="no-print flex flex-col gap-2 rounded-2xl border border-navy-900/10 bg-white p-4 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={liveQuery}
          onChange={(e) => setLiveQuery(e.target.value)}
          placeholder={`Search Google Places for more in ${destination} (e.g., "vegan cafes", "museums")`}
          className="flex-1 rounded-xl border border-navy-900/15 bg-sand-50 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSearchingLive || !liveQuery.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
        >
          <Search className="h-3.5 w-3.5" />
          <span>{isSearchingLive ? "Searching..." : "Fetch Live Places"}</span>
        </button>
      </form>

      {liveError && (
        <p className="text-xs font-medium text-red-600">{liveError}</p>
      )}

      {/* Cards grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((place) => {
          const isVerified = place.source === "google_places";
          return (
            <article
              key={place.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <div className="relative h-44 bg-navy-900/5">
                {place.photoUrl ? (
                  <img
                    src={place.photoUrl}
                    alt={place.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-navy-900 to-navy-700 px-4 text-center text-white">
                    <MapPin className="h-7 w-7 text-brand-100 opacity-80" />
                    <span className="mt-2 text-xs font-medium text-slate-200">
                      Photo unavailable
                    </span>
                  </div>
                )}

                <span className="absolute left-3 top-3 rounded-full bg-navy-950/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {CATEGORY_LABELS[place.category]}
                </span>

                <span
                  className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm ${
                    isVerified
                      ? "bg-emerald-600/90 text-white"
                      : "bg-amber-100/95 text-amber-900"
                  }`}
                >
                  {isVerified ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Google Places</span>
                    </>
                  ) : (
                    <span>AI Suggestion</span>
                  )}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    {place.name}
                  </h3>

                  {/* Rating row — never invented */}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    {place.rating !== null ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>{place.rating.toFixed(1)}</span>
                        {place.userRatingCount !== null && (
                          <span className="font-normal text-navy-700/70">
                            ({place.userRatingCount.toLocaleString()} reviews)
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-navy-700/60">
                        Live rating unavailable
                      </span>
                    )}

                    {place.isOpenNow !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          place.isOpenNow
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {place.isOpenNow ? "Open now" : "Closed now"}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-navy-700/85">
                    {place.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-navy-700/80">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                      <span>
                        {place.address || "Verified address unavailable"}
                      </span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                      <span>
                        {place.openingHours && place.openingHours.length > 0
                          ? place.openingHours[0]
                          : "Opening hours unavailable"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-navy-900/10 pt-3.5">
                  <div className="text-xs">
                    {place.approxCost !== null ? (
                      <span className="font-semibold text-navy-900">
                        Est. {formatCurrency(place.approxCost, currency)}
                      </span>
                    ) : place.priceLevel ? (
                      <span className="font-semibold text-navy-900">
                        {place.priceLevel}
                      </span>
                    ) : (
                      <span className="text-navy-700/60">Cost varies</span>
                    )}
                  </div>

                  {place.googleMapsUri && (
                    <a
                      href={place.googleMapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
