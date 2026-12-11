import { NextResponse } from "next/server";
import { z } from "zod";
import { getGoogleMapsServerConfig } from "@/lib/env";
import { computeDayRoute } from "@/lib/google-routes";

const routeRequestSchema = z.object({
  waypoints: z
    .array(
      z.object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
    )
    .min(2)
    .max(20),
  preferredTransport: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const { isPlacesConfigured } = getGoogleMapsServerConfig();
    if (!isPlacesConfigured) {
      return NextResponse.json(
        { error: "GOOGLE_MAPS_API_KEY is not configured on the server." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = routeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide at least 2 valid coordinate waypoints." },
        { status: 400 }
      );
    }

    const route = await computeDayRoute(
      parsed.data.waypoints,
      parsed.data.preferredTransport
    );

    if (!route) {
      return NextResponse.json(
        { error: "Unable to compute route for the given locations." },
        { status: 404 }
      );
    }

    return NextResponse.json({ route });
  } catch (error) {
    console.error("Routes API route error:", error);
    return NextResponse.json(
      { error: "Failed to calculate route." },
      { status: 500 }
    );
  }
}
