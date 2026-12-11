"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { AlertCircle, ExternalLink, MapPin, Navigation } from "lucide-react";
import type { DayPlan, VerifiedPlace } from "@/types/trip";

interface InteractiveMapProps {
  destination: string;
  destinationCoordinates: { lat: number; lng: number } | null;
  places: VerifiedPlace[];
  itinerary: DayPlan[];
}

export function InteractiveMap({
  destination,
  destinationCoordinates,
  places,
  itinerary,
}: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");
  const [mapError, setMapError] = useState<string | null>(null);
  const [isLoadingMap, setIsLoadingMap] = useState(true);

  const browserApiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || "";
  const isBrowserKeyConfigured = Boolean(
    browserApiKey && !browserApiKey.includes("your-google-maps")
  );

  const placeMap = useMemo(
    () => new Map(places.map((p) => [p.id, p])),
    [places]
  );

  const displayedPlaces = useMemo(() => {
    if (selectedDay === "all") {
      return places.filter((p) => p.lat !== null && p.lng !== null);
    }

    const day = itinerary.find((d) => d.dayNumber === selectedDay);
    if (!day) return [];

    const ordered: VerifiedPlace[] = [];
    for (const stop of day.stops) {
      if (stop.placeId) {
        const found = placeMap.get(stop.placeId);
        if (found && found.lat !== null && found.lng !== null) {
          ordered.push(found);
        }
      }
    }
    return ordered;
  }, [selectedDay, places, itinerary, placeMap]);

  useEffect(() => {
    if (!isBrowserKeyConfigured || !mapContainerRef.current) {
      setIsLoadingMap(false);
      return;
    }

    let cancelled = false;
    setIsLoadingMap(true);
    setMapError(null);

    const loader = new Loader({
      apiKey: browserApiKey,
      version: "weekly",
      libraries: ["geometry", "marker"],
    });

    loader
      .load()
      .then((google) => {
        if (cancelled || !mapContainerRef.current) return;

        const center =
          displayedPlaces[0] &&
          displayedPlaces[0].lat !== null &&
          displayedPlaces[0].lng !== null
            ? { lat: displayedPlaces[0].lat, lng: displayedPlaces[0].lng }
            : destinationCoordinates ?? { lat: 20.5937, lng: 78.9629 };

        const map = new google.maps.Map(mapContainerRef.current, {
          center,
          zoom: displayedPlaces.length > 0 ? 12 : 11,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        const bounds = new google.maps.LatLngBounds();
        const infoWindow = new google.maps.InfoWindow();

        displayedPlaces.forEach((place, idx) => {
          if (place.lat === null || place.lng === null) return;
          const position = { lat: place.lat, lng: place.lng };
          bounds.extend(position);

          const marker = new google.maps.Marker({
            position,
            map,
            label: {
              text: `${idx + 1}`,
              color: "#ffffff",
              fontWeight: "bold",
              fontSize: "12px",
            },
            title: place.name,
          });

          marker.addListener("click", () => {
            const ratingHtml =
              place.rating !== null
                ? `<div style="margin-top:4px;font-size:12px;color:#0f1e3d;">★ ${place.rating.toFixed(1)} (${place.userRatingCount ?? 0} reviews)</div>`
                : "";
            const addressHtml = place.address
              ? `<div style="margin-top:4px;font-size:12px;color:#475569;">${place.address}</div>`
              : "";
            const linkHtml = place.googleMapsUri
              ? `<div style="margin-top:6px;"><a href="${place.googleMapsUri}" target="_blank" rel="noopener noreferrer" style="color:#0f766e;font-weight:600;font-size:12px;text-decoration:underline;">Open in Google Maps</a></div>`
              : "";

            infoWindow.setContent(
              `<div style="max-width:240px;font-family:sans-serif;">
                <div style="font-weight:700;font-size:14px;color:#0f1e3d;">${place.name}</div>
                <div style="font-size:11px;text-transform:uppercase;color:#0d9488;font-weight:600;margin-top:2px;">${place.category.replace("_", " ")}</div>
                ${ratingHtml}
                ${addressHtml}
                ${linkHtml}
              </div>`
            );
            infoWindow.open(map, marker);
          });
        });

        // Draw route polyline for a selected day when available
        if (selectedDay !== "all") {
          const day = itinerary.find((d) => d.dayNumber === selectedDay);
          if (day?.routePolyline && google.maps.geometry?.encoding) {
            const path = google.maps.geometry.encoding.decodePath(
              day.routePolyline
            );
            new google.maps.Polyline({
              path,
              geodesic: true,
              strokeColor: "#0D9488",
              strokeOpacity: 0.9,
              strokeWeight: 4,
              map,
            });
          } else if (displayedPlaces.length >= 2) {
            const fallbackPath = displayedPlaces
              .filter((p) => p.lat !== null && p.lng !== null)
              .map((p) => ({ lat: p.lat as number, lng: p.lng as number }));
            new google.maps.Polyline({
              path: fallbackPath,
              geodesic: true,
              strokeColor: "#0F1E3D",
              strokeOpacity: 0.55,
              strokeWeight: 3,
              map,
            });
          }
        }

        if (displayedPlaces.length > 1) {
          map.fitBounds(bounds, 60);
        }

        setIsLoadingMap(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Google Maps JS load error:", err);
        setMapError(
          "Could not load Google Maps JavaScript API. Check NEXT_PUBLIC_GOOGLE_MAPS_API_KEY and billing/restrictions."
        );
        setIsLoadingMap(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    browserApiKey,
    isBrowserKeyConfigured,
    displayedPlaces,
    destinationCoordinates,
    selectedDay,
    itinerary,
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy-900/10 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDay("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedDay === "all"
                ? "bg-navy-900 text-white"
                : "bg-sand-100 text-navy-800 hover:bg-sand-200"
            }`}
          >
            All Verified Locations ({places.filter((p) => p.lat !== null).length})
          </button>
          {itinerary.map((day) => (
            <button
              key={day.dayNumber}
              type="button"
              onClick={() => setSelectedDay(day.dayNumber)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedDay === day.dayNumber
                  ? "bg-brand-600 text-white"
                  : "bg-sand-100 text-navy-800 hover:bg-sand-200"
              }`}
            >
              Day {day.dayNumber} Route
            </button>
          ))}
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            destination
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          <span>Open {destination} in Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {!isBrowserKeyConfigured ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <h3 className="font-bold">
                  Showing OpenStreetMap Preview (Google Maps JS key not configured)
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-amber-800">
                  Add{" "}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
                  </code>{" "}
                  for full Google Maps custom markers and route polylines. You
                  can still explore the area below or open any stop directly in
                  Google Maps.
                </p>
              </div>
            </div>
          </div>

          {destinationCoordinates && (
            <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-card">
              <iframe
                title={`OpenStreetMap preview for ${destination}`}
                className="h-[420px] w-full border-0"
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                  destinationCoordinates.lng - 0.12
                }%2C${destinationCoordinates.lat - 0.08}%2C${
                  destinationCoordinates.lng + 0.12
                }%2C${destinationCoordinates.lat + 0.08}&layer=mapnik&marker=${
                  destinationCoordinates.lat
                }%2C${destinationCoordinates.lng}`}
              />
            </div>
          )}
        </div>
      ) : mapError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {mapError}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-card">
          {isLoadingMap && (
            <div className="flex h-[460px] items-center justify-center bg-sand-50 text-sm font-medium text-navy-700">
              Loading interactive Google Map...
            </div>
          )}
          <div
            ref={mapContainerRef}
            className={`h-[460px] w-full ${isLoadingMap ? "hidden" : "block"}`}
          />
        </div>
      )}

      {/* Location list linked to the map */}
      <div className="rounded-2xl border border-navy-900/10 bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
          <Navigation className="h-4 w-4 text-brand-600" />
          <span>
            {selectedDay === "all"
              ? "Mapped Locations"
              : `Day ${selectedDay} Route Stops`}
          </span>
        </h3>

        {displayedPlaces.length === 0 ? (
          <p className="mt-3 text-xs text-navy-700/75">
            No geocoded Google Places coordinates are available for this filter
            yet. Ensure <code className="font-mono">GOOGLE_MAPS_API_KEY</code> is
            configured so places can be geocoded.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayedPlaces.map((place, idx) => (
              <div
                key={`${place.id}-${idx}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-navy-900/10 bg-sand-50 p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-navy-900">
                      {place.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-navy-700/75">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="line-clamp-1">
                        {place.address || `${place.lat?.toFixed(4)}, ${place.lng?.toFixed(4)}`}
                      </span>
                    </p>
                  </div>
                </div>
                {place.googleMapsUri && (
                  <a
                    href={place.googleMapsUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-xs font-semibold text-brand-600 hover:underline"
                  >
                    Map
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
