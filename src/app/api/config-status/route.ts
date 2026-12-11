import { NextResponse } from "next/server";
import { getGoogleMapsServerConfig, getOpenAIConfig } from "@/lib/env";

export async function GET() {
  const openai = getOpenAIConfig();
  const maps = getGoogleMapsServerConfig();

  return NextResponse.json({
    openaiConfigured: openai.isConfigured,
    googlePlacesConfigured: maps.isPlacesConfigured,
    googleRoutesConfigured: maps.isPlacesConfigured,
    googleMapsBrowserConfigured: maps.isBrowserMapConfigured,
  });
}
