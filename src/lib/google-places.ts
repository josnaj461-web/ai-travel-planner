import { getGoogleMapsServerConfig } from "@/lib/env";
import type { PlaceCategory, VerifiedPlace } from "@/types/trip";

interface GooglePlaceApiItem {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
  priceLevel?: string;
  googleMapsUri?: string;
  photos?: { name?: string }[];
  editorialSummary?: { text?: string };
}

const PLACES_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.regularOpeningHours",
  "places.priceLevel",
  "places.googleMapsUri",
  "places.photos",
  "places.editorialSummary",
].join(",");

function formatPriceLevel(priceLevel?: string): string | null {
  switch (priceLevel) {
    case "PRICE_LEVEL_FREE":
      return "Free";
    case "PRICE_LEVEL_INEXPENSIVE":
      return "Budget-friendly ($)";
    case "PRICE_LEVEL_MODERATE":
      return "Moderate ($$)";
    case "PRICE_LEVEL_EXPENSIVE":
      return "Upscale ($$$)";
    case "PRICE_LEVEL_VERY_EXPENSIVE":
      return "Luxury ($$$$)";
    default:
      return null;
  }
}

function buildPhotoProxyUrl(photoName?: string): string | null {
  if (!photoName) return null;
  return `/api/places/photo?name=${encodeURIComponent(photoName)}`;
}

/**
 * Searches Google Places API (New) for real-world place data.
 * Returns null if the server API key is missing or no match is found.
 */
export async function searchGooglePlacesText(
  query: string,
  maxResultCount = 1
): Promise<GooglePlaceApiItem[]> {
  const { serverKey, isPlacesConfigured } = getGoogleMapsServerConfig();
  if (!isPlacesConfigured) {
    return [];
  }

  try {
    const response = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": serverKey,
          "X-Goog-FieldMask": PLACES_FIELD_MASK,
        },
        body: JSON.stringify({
          textQuery: query,
          maxResultCount,
          languageCode: "en",
        }),
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!response.ok) {
      console.error(
        `Google Places API error (${response.status}):`,
        await response.text().catch(() => "")
      );
      return [];
    }

    const data = (await response.json()) as { places?: GooglePlaceApiItem[] };
    return data.places ?? [];
  } catch (error) {
    console.error("Google Places search failed:", error);
    return [];
  }
}

export async function lookupDestinationCoordinates(
  destination: string
): Promise<{ lat: number; lng: number } | null> {
  const results = await searchGooglePlacesText(destination, 1);
  const loc = results[0]?.location;
  if (typeof loc?.latitude === "number" && typeof loc?.longitude === "number") {
    return { lat: loc.latitude, lng: loc.longitude };
  }

  // Free no-key fallback (Open-Meteo Geocoding) when Google Places is unconfigured
  try {
    const cityOnly = destination.split(",")[0]?.trim() || destination;
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        cityOnly
      )}&count=1&language=en&format=json`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      results?: { latitude?: number; longitude?: number }[];
    };
    const first = data.results?.[0];
    if (
      typeof first?.latitude === "number" &&
      typeof first?.longitude === "number"
    ) {
      return { lat: first.latitude, lng: first.longitude };
    }
  } catch {
    // Ignore fallback geocoding failures
  }

  return null;
}

export interface RawRecommendedPlace {
  name: string;
  category: PlaceCategory;
  description: string;
  searchQuery: string;
  approxCost: number;
}

/**
 * Enriches AI-suggested places with verified Google Places API data.
 * Never fabricates ratings, hours, or addresses if Google Places is unavailable.
 */
export async function enrichPlacesWithGoogle(
  destination: string,
  rawPlaces: RawRecommendedPlace[]
): Promise<{ places: VerifiedPlace[]; googlePlacesActive: boolean }> {
  const { isPlacesConfigured } = getGoogleMapsServerConfig();

  if (!isPlacesConfigured) {
    const unverified: VerifiedPlace[] = rawPlaces.map((p, idx) => ({
      id: `place-${idx + 1}`,
      name: p.name,
      category: p.category,
      description: p.description,
      searchQuery: p.searchQuery,
      source: "ai_unverified",
      address: null,
      rating: null,
      userRatingCount: null,
      openingHours: null,
      isOpenNow: null,
      priceLevel: null,
      approxCost: p.approxCost,
      photoUrl: null,
      googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        p.searchQuery || `${p.name} ${destination}`
      )}`,
      lat: null,
      lng: null,
    }));

    return { places: unverified, googlePlacesActive: false };
  }

  // Enrich in bounded parallel batches to stay fast and avoid rate limits
  const enriched = await Promise.all(
    rawPlaces.map(async (p, idx): Promise<VerifiedPlace> => {
      const query = p.searchQuery || `${p.name}, ${destination}`;
      const results = await searchGooglePlacesText(query, 1);
      const match = results[0];

      if (!match || !match.displayName?.text) {
        return {
          id: `place-${idx + 1}`,
          name: p.name,
          category: p.category,
          description: p.description,
          searchQuery: query,
          source: "ai_unverified",
          address: null,
          rating: null,
          userRatingCount: null,
          openingHours: null,
          isOpenNow: null,
          priceLevel: null,
          approxCost: p.approxCost,
          photoUrl: null,
          googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            query
          )}`,
          lat: null,
          lng: null,
        };
      }

      return {
        id: match.id || `place-${idx + 1}`,
        name: match.displayName.text,
        category: p.category,
        description: match.editorialSummary?.text || p.description,
        searchQuery: query,
        source: "google_places",
        address: match.formattedAddress ?? null,
        rating: typeof match.rating === "number" ? match.rating : null,
        userRatingCount:
          typeof match.userRatingCount === "number"
            ? match.userRatingCount
            : null,
        openingHours: match.regularOpeningHours?.weekdayDescriptions ?? null,
        isOpenNow:
          typeof match.regularOpeningHours?.openNow === "boolean"
            ? match.regularOpeningHours.openNow
            : null,
        priceLevel: formatPriceLevel(match.priceLevel),
        approxCost: p.approxCost,
        photoUrl: buildPhotoProxyUrl(match.photos?.[0]?.name),
        googleMapsUri:
          match.googleMapsUri ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            query
          )}`,
        lat: match.location?.latitude ?? null,
        lng: match.location?.longitude ?? null,
      };
    })
  );

  const anyVerified = enriched.some((p) => p.source === "google_places");
  return { places: enriched, googlePlacesActive: anyVerified };
}

/**
 * Direct Google Places search for live attractions or restaurants in a destination.
 */
export async function searchVerifiedDestinationPlaces(
  query: string,
  category: PlaceCategory,
  maxResultCount = 6
): Promise<VerifiedPlace[]> {
  const results = await searchGooglePlacesText(query, maxResultCount);
  return results.map((match, idx) => ({
    id: match.id || `live-place-${idx + 1}`,
    name: match.displayName?.text || "Unknown Place",
    category,
    description:
      match.editorialSummary?.text ||
      "Verified place listing retrieved from Google Places.",
    searchQuery: query,
    source: "google_places",
    address: match.formattedAddress ?? null,
    rating: typeof match.rating === "number" ? match.rating : null,
    userRatingCount:
      typeof match.userRatingCount === "number" ? match.userRatingCount : null,
    openingHours: match.regularOpeningHours?.weekdayDescriptions ?? null,
    isOpenNow:
      typeof match.regularOpeningHours?.openNow === "boolean"
        ? match.regularOpeningHours.openNow
        : null,
    priceLevel: formatPriceLevel(match.priceLevel),
    approxCost: null,
    photoUrl: buildPhotoProxyUrl(match.photos?.[0]?.name),
    googleMapsUri:
      match.googleMapsUri ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        match.displayName?.text || query
      )}`,
    lat: match.location?.latitude ?? null,
    lng: match.location?.longitude ?? null,
  }));
}
