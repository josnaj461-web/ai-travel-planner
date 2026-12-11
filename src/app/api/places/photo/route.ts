import { NextResponse } from "next/server";
import { getGoogleMapsServerConfig } from "@/lib/env";

const PHOTO_NAME_PATTERN = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

/**
 * Server-side image proxy for Google Places Photos.
 * Keeps GOOGLE_MAPS_API_KEY strictly on the server so it is never exposed in <img> URLs.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name")?.trim() || "";

  if (!PHOTO_NAME_PATTERN.test(name)) {
    return NextResponse.json({ error: "Invalid photo reference." }, { status: 400 });
  }

  const { serverKey, isPlacesConfigured } = getGoogleMapsServerConfig();
  if (!isPlacesConfigured) {
    return NextResponse.json(
      { error: "Google Maps API key not configured." },
      { status: 503 }
    );
  }

  try {
    const mediaUrl = `https://places.googleapis.com/v1/${name}/media?maxWidthPx=900&key=${encodeURIComponent(
      serverKey
    )}`;
    const upstream = await fetch(mediaUrl, {
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Photo unavailable." },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load place photo." },
      { status: 502 }
    );
  }
}
