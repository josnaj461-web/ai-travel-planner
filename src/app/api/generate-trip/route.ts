import { NextResponse } from "next/server";
import { getGoogleMapsServerConfig } from "@/lib/env";
import { buildBudgetSummary } from "@/lib/budget";
import {
  enrichPlacesWithGoogle,
  lookupDestinationCoordinates,
  searchVerifiedDestinationPlaces,
  type RawRecommendedPlace,
} from "@/lib/google-places";
import { computeDayRoute } from "@/lib/google-routes";
import { generateStructuredTripPlan } from "@/lib/openai";
import { calculateTripDays, tripRequestSchema } from "@/lib/validation";
import type { DayPlan, ItineraryStop, TripPlan, VerifiedPlace } from "@/types/trip";

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findMatchingPlace(
  placeName: string,
  places: VerifiedPlace[]
): VerifiedPlace | undefined {
  const target = normalizeName(placeName);
  if (!target) return undefined;

  return (
    places.find((p) => normalizeName(p.name) === target) ||
    places.find(
      (p) =>
        normalizeName(p.name).includes(target) ||
        target.includes(normalizeName(p.name))
    )
  );
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      request?: unknown;
      focusDayNumber?: number;
    };

    const rawInput = body?.request ?? body;
    const parsed = tripRequestSchema.safeParse(rawInput);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted trip details and try again.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const tripRequest = parsed.data;
    const daysCount = calculateTripDays(
      tripRequest.departureDate,
      tripRequest.returnDate
    );

    const { payload, model } = await generateStructuredTripPlan(
      tripRequest,
      typeof body?.focusDayNumber === "number" ? body.focusDayNumber : undefined
    );

    // Ensure every itinerary stop's place is also in the Google Places lookup list
    const placeList: RawRecommendedPlace[] = [...payload.recommendedPlaces];
    const seen = new Set(placeList.map((p) => normalizeName(p.name)));

    for (const day of payload.itinerary) {
      for (const stop of day.stops) {
        const key = normalizeName(stop.placeName);
        if (key && !seen.has(key)) {
          seen.add(key);
          placeList.push({
            name: stop.placeName,
            category: stop.category === "food" ? "restaurant" : "attraction",
            description: stop.description,
            searchQuery: `${stop.placeName}, ${tripRequest.destination}`,
            approxCost: stop.estimatedCost,
          });
        }
      }
    }

    // Limit to 18 places per generation to keep latency reasonable
    const boundedPlaceList = placeList.slice(0, 18);

    const [{ places: enrichedPlaces, googlePlacesActive }, destinationCoords] =
      await Promise.all([
        enrichPlacesWithGoogle(tripRequest.destination, boundedPlaceList),
        lookupDestinationCoordinates(tripRequest.destination),
      ]);

    // Also fetch a few top live restaurants if Google Places is active and restaurants are sparse
    const { isPlacesConfigured } = getGoogleMapsServerConfig();
    let allPlaces = enrichedPlaces;
    if (
      isPlacesConfigured &&
      enrichedPlaces.filter((p) => p.category === "restaurant").length < 3
    ) {
      const extraRestaurants = await searchVerifiedDestinationPlaces(
        `best restaurants in ${tripRequest.destination}`,
        "restaurant",
        3
      );
      const existingIds = new Set(allPlaces.map((p) => p.id));
      allPlaces = [
        ...allPlaces,
        ...extraRestaurants.filter((r) => !existingIds.has(r.id)),
      ];
    }

    // Build day-by-day itinerary and compute Google Routes where coordinates exist
    let anyRouteComputed = false;
    const itinerary: DayPlan[] = await Promise.all(
      payload.itinerary.map(async (rawDay, dayIdx) => {
        const matchedStops = rawDay.stops.map((stop, stopIdx) => {
          const matchedPlace = findMatchingPlace(stop.placeName, allPlaces);
          return {
            raw: stop,
            matchedPlace,
            id: `day-${rawDay.dayNumber}-stop-${stopIdx + 1}`,
          };
        });

        const coordsWithStopIdx = matchedStops
          .map((item, idx) =>
            item.matchedPlace?.lat != null && item.matchedPlace?.lng != null
              ? {
                  stopIdx: idx,
                  lat: item.matchedPlace.lat,
                  lng: item.matchedPlace.lng,
                }
              : null
          )
          .filter(
            (v): v is { stopIdx: number; lat: number; lng: number } =>
              v !== null
          );

        const computedRoute =
          coordsWithStopIdx.length >= 2
            ? await computeDayRoute(
                coordsWithStopIdx.map(({ lat, lng }) => ({ lat, lng })),
                tripRequest.preferredTransport
              )
            : null;

        if (computedRoute) {
          anyRouteComputed = true;
        }

        const stops: ItineraryStop[] = matchedStops.map((item, idx) => {
          const isLastStop = idx === matchedStops.length - 1;
          let travelToNext: ItineraryStop["travelToNext"] = null;

          if (!isLastStop) {
            const legIndex = coordsWithStopIdx.findIndex(
              (c) => c.stopIdx === idx
            );
            const nextHasCoord =
              legIndex >= 0 &&
              coordsWithStopIdx[legIndex + 1]?.stopIdx === idx + 1;

            if (computedRoute && nextHasCoord && computedRoute.legs[legIndex]) {
              travelToNext = {
                durationText: computedRoute.legs[legIndex].durationText,
                distanceText: computedRoute.legs[legIndex].distanceText,
                source: "google_routes",
              };
            } else if (
              typeof item.raw.estimatedTravelMinutesToNext === "number" &&
              item.raw.estimatedTravelMinutesToNext > 0
            ) {
              travelToNext = {
                durationText: `~${item.raw.estimatedTravelMinutesToNext} min (AI estimate)`,
                distanceText: "",
                source: "ai_estimate",
              };
            } else {
              travelToNext = {
                durationText: "Route data unavailable",
                distanceText: "",
                source: "unavailable",
              };
            }
          }

          return {
            id: item.id,
            timeSlot: item.raw.timeSlot,
            title: item.raw.title,
            placeName: item.matchedPlace?.name || item.raw.placeName,
            description: item.raw.description,
            estimatedDuration: item.raw.estimatedDuration,
            estimatedCost: Math.max(0, Math.round(item.raw.estimatedCost)),
            category: item.raw.category,
            placeId: item.matchedPlace?.id ?? null,
            travelToNext,
          };
        });

        const estimatedDayCost = stops.reduce(
          (sum, s) => sum + s.estimatedCost,
          0
        );

        return {
          dayNumber: rawDay.dayNumber || dayIdx + 1,
          date: rawDay.date,
          theme: rawDay.theme,
          areaFocus: rawDay.areaFocus,
          stops,
          recommendedRestaurants: rawDay.recommendedRestaurants,
          estimatedDayCost,
          routePolyline: computedRoute?.encodedPolyline ?? null,
        };
      })
    );

    const budget = buildBudgetSummary({
      currency: tripRequest.currency,
      userBudget: tripRequest.totalBudget,
      daysCount,
      accommodationTotal: payload.budgetBreakdown.accommodationTotal,
      accommodationNotes: payload.budgetBreakdown.accommodationNotes,
      foodTotal: payload.budgetBreakdown.foodTotal,
      foodNotes: payload.budgetBreakdown.foodNotes,
      transportationTotal: payload.budgetBreakdown.transportationTotal,
      transportationNotes: payload.budgetBreakdown.transportationNotes,
      sightseeingTotal: payload.budgetBreakdown.sightseeingTotal,
      sightseeingNotes: payload.budgetBreakdown.sightseeingNotes,
      shoppingMiscTotal: payload.budgetBreakdown.shoppingMiscTotal,
      shoppingMiscNotes: payload.budgetBreakdown.shoppingMiscNotes,
      savingSuggestions: payload.budgetBreakdown.savingSuggestions,
    });

    const verifiedCount = allPlaces.filter(
      (p) => p.source === "google_places"
    ).length;

    const firstCoordPlace = allPlaces.find(
      (p) => p.lat !== null && p.lng !== null
    );

    const tripPlan: TripPlan = {
      id: `trip-${Date.now()}`,
      createdAt: new Date().toISOString(),
      request: tripRequest,
      daysCount,
      overview: payload.overview,
      destinationCoordinates:
        destinationCoords ??
        (firstCoordPlace &&
        firstCoordPlace.lat !== null &&
        firstCoordPlace.lng !== null
          ? { lat: firstCoordPlace.lat, lng: firstCoordPlace.lng }
          : null),
      places: allPlaces,
      itinerary,
      budget,
      dataSources: {
        aiModel: model,
        placesVerifiedCount: verifiedCount,
        totalPlacesCount: allPlaces.length,
        googlePlacesActive,
        googleRoutesActive: anyRouteComputed,
        generatedAt: new Date().toISOString(),
      },
    };

    return NextResponse.json({ tripPlan });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred while generating your trip.";

    const status = message.includes("OPENAI_API_KEY")
      ? 503
      : message.toLowerCase().includes("rate limit") ||
          message.includes("429")
        ? 429
        : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
