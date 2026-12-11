import { getGoogleMapsServerConfig } from "@/lib/env";

export interface RouteCoordinate {
  lat: number;
  lng: number;
}

export interface ComputedLeg {
  durationText: string;
  distanceText: string;
}

export interface ComputedDayRoute {
  legs: ComputedLeg[];
  encodedPolyline: string | null;
}

function formatDurationSeconds(durationStr?: string): string {
  if (!durationStr) return "Unavailable";
  const seconds = parseInt(durationStr.replace("s", ""), 10);
  if (Number.isNaN(seconds) || seconds <= 0) return "1 min";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs} hr ${remMins} min` : `${hrs} hr`;
}

function formatDistanceMeters(meters?: number): string {
  if (typeof meters !== "number" || meters < 0) return "";
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Calls Google Routes API (v2 computeRoutes) for an ordered list of coordinates.
 * Returns null if fewer than 2 coordinates are provided or the Routes API is unavailable.
 */
export async function computeDayRoute(
  waypoints: RouteCoordinate[],
  preferredTransport = "Flexible / Mixed"
): Promise<ComputedDayRoute | null> {
  const { serverKey, isPlacesConfigured } = getGoogleMapsServerConfig();
  if (!isPlacesConfigured || waypoints.length < 2) {
    return null;
  }

  const origin = waypoints[0];
  const destination = waypoints[waypoints.length - 1];
  const intermediates = waypoints.slice(1, -1).map((point) => ({
    location: { latLng: { latitude: point.lat, longitude: point.lng } },
  }));

  const travelMode = preferredTransport.toLowerCase().includes("walking")
    ? "WALK"
    : "DRIVE";

  try {
    const response = await fetch(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": serverKey,
          "X-Goog-FieldMask":
            "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.duration,routes.legs.distanceMeters",
        },
        body: JSON.stringify({
          origin: {
            location: { latLng: { latitude: origin.lat, longitude: origin.lng } },
          },
          destination: {
            location: {
              latLng: { latitude: destination.lat, longitude: destination.lng },
            },
          },
          ...(intermediates.length > 0 ? { intermediates } : {}),
          travelMode,
          routingPreference:
            travelMode === "DRIVE" ? "TRAFFIC_UNAWARE" : undefined,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!response.ok) {
      console.error(
        `Google Routes API error (${response.status}):`,
        await response.text().catch(() => "")
      );
      return null;
    }

    const data = (await response.json()) as {
      routes?: {
        polyline?: { encodedPolyline?: string };
        legs?: { duration?: string; distanceMeters?: number }[];
      }[];
    };

    const route = data.routes?.[0];
    if (!route || !route.legs) {
      return null;
    }

    return {
      legs: route.legs.map((leg) => ({
        durationText: formatDurationSeconds(leg.duration),
        distanceText: formatDistanceMeters(leg.distanceMeters),
      })),
      encodedPolyline: route.polyline?.encodedPolyline ?? null,
    };
  } catch (error) {
    console.error("Google Routes API failed:", error);
    return null;
  }
}
