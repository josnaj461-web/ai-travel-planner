/**
 * Server-side environment helper.
 * Never import this file from Client Components ("use client").
 */

export function getOpenAIConfig() {
  const apiKey = process.env.OPENAI_API_KEY?.trim() || "";
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  return {
    apiKey,
    model,
    isConfigured: Boolean(apiKey && !apiKey.startsWith("sk-your-")),
  };
}

export function getGoogleMapsServerConfig() {
  const serverKey = process.env.GOOGLE_MAPS_API_KEY?.trim() || "";
  const browserKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || "";

  return {
    serverKey,
    isPlacesConfigured: Boolean(serverKey && !serverKey.includes("your-google-maps")),
    isBrowserMapConfigured: Boolean(browserKey && !browserKey.includes("your-google-maps")),
  };
}
