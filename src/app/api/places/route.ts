import { NextResponse } from "next/server";
import { z } from "zod";
import { getGoogleMapsServerConfig } from "@/lib/env";
import { searchVerifiedDestinationPlaces } from "@/lib/google-places";

const placesQuerySchema = z.object({
  query: z.string().trim().min(2).max(160),
  category: z.enum(["attraction", "restaurant", "hidden_gem"]).default("attraction"),
  limit: z.number().int().min(1).max(10).default(6),
});

export async function POST(req: Request) {
  try {
    const { isPlacesConfigured } = getGoogleMapsServerConfig();
    if (!isPlacesConfigured) {
      return NextResponse.json(
        {
          error:
            "GOOGLE_MAPS_API_KEY is not configured on the server. Add it to .env.local to retrieve live Google Places data.",
          places: [],
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = placesQuerySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid place search parameters." },
        { status: 400 }
      );
    }

    const places = await searchVerifiedDestinationPlaces(
      parsed.data.query,
      parsed.data.category,
      parsed.data.limit
    );

    return NextResponse.json({ places });
  } catch (error) {
    console.error("Places API route error:", error);
    return NextResponse.json(
      { error: "Failed to fetch place information from Google Places." },
      { status: 500 }
    );
  }
}
