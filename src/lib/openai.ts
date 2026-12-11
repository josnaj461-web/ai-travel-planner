import OpenAI from "openai";
import { getOpenAIConfig } from "@/lib/env";
import {
  aiGeneratedTripSchema,
  calculateTripDays,
  type AiGeneratedTripPayload,
} from "@/lib/validation";
import type { TripRequest } from "@/types/trip";

function createOpenAIClient(): { client: OpenAI; model: string } {
  const { apiKey, baseURL, model, isConfigured } = getOpenAIConfig();
  if (!isConfigured) {
    throw new Error(
      "OPENAI_API_KEY is not configured on the server. Add it to .env.local to generate AI travel plans."
    );
  }
  return {
    client: new OpenAI({
      apiKey,
      ...(baseURL ? { baseURL } : {}),
    }),
    model,
  };
}

function buildTripPrompt(
  request: TripRequest,
  daysCount: number,
  focusDayNumber?: number
): string {
  const dayConstraint = focusDayNumber
    ? `Regenerate fresh recommendations while keeping the full ${daysCount}-day structure, giving special creative focus and new options to Day ${focusDayNumber}.`
    : `Generate a complete ${daysCount}-day itinerary covering dates from ${request.departureDate} to ${request.returnDate}.`;

  return `You are an expert AI travel planner and local destination specialist.
Create a realistic, practical, well-paced personalized travel plan in strict JSON format.

USER TRIP DETAILS:
- Destination: ${request.destination}
- Starting Location: ${request.startingLocation}
- Dates: ${request.departureDate} to ${request.returnDate} (${daysCount} days)
- Travellers: ${request.travellers}
- Total Budget: ${request.totalBudget} ${request.currency}
- Travel Style: ${request.travelStyle}
- Interests: ${request.interests.join(", ")}
- Preferred Transportation: ${request.preferredTransport}
- Accommodation Preference: ${request.accommodationPreference}
- Additional Requirements: ${request.additionalRequirements || "None specified"}

CRITICAL ACCURACY & QUALITY RULES:
1. ${dayConstraint}
2. Group nearby attractions on the same day so the traveller avoids excessive back-and-forth commuting.
3. Recommend real, well-known places, neighbourhoods, dishes, and restaurants in ${request.destination} — NEVER invent fake ratings, review counts, street addresses, or opening hours. (Our backend will look up live verified ratings, addresses, and hours from Google Places.)
4. All monetary costs MUST be realistic estimates in ${request.currency} for ALL ${request.travellers} traveller(s) combined over ${daysCount} day(s).
5. If the user's budget is tight for the requested style/duration, do NOT silently understate costs — give honest cost estimates and provide practical saving suggestions in budgetBreakdown.savingSuggestions.
6. Ensure recommendedPlaces includes at least 8 distinct entries (a balanced mix of "attraction", "restaurant", and "hidden_gem") and that every itinerary stop's "placeName" matches or closely corresponds to a real place that can be searched on Google Maps.

OUTPUT JSON SCHEMA (return ONLY valid JSON matching this exact structure):
{
  "overview": {
    "summary": "2-3 sentence engaging destination summary tailored to their trip",
    "bestTimeNote": "Practical seasonal/weather tip for the selected dates",
    "localTransportTips": ["tip 1", "tip 2", "tip 3"],
    "accommodationAreas": [
      {
        "name": "Neighborhood name",
        "whyStayHere": "Why it fits their style and interests",
        "priceRangeEstimate": "Approx nightly range in ${request.currency}"
      }
    ],
    "localFoodMustTries": ["dish 1", "dish 2", "dish 3", "dish 4"],
    "packingAndTravelTips": ["tip 1", "tip 2", "tip 3", "tip 4"]
  },
  "recommendedPlaces": [
    {
      "name": "Exact real place or restaurant name",
      "category": "attraction" | "restaurant" | "hidden_gem",
      "description": "Concise 1-2 sentence practical reason to visit",
      "searchQuery": "Place Name, ${request.destination}",
      "approxCost": 500
    }
  ],
  "itinerary": [
    {
      "dayNumber": 1,
      "date": "YYYY-MM-DD",
      "theme": "Short day theme",
      "areaFocus": "Primary neighborhood or zone",
      "stops": [
        {
          "timeSlot": "Morning" | "Afternoon" | "Evening",
          "title": "Short activity headline",
          "placeName": "Real place or restaurant name",
          "description": "What to do here and practical tips",
          "estimatedDuration": "2 hours",
          "estimatedCost": 600,
          "category": "sightseeing" | "food" | "activity" | "transport",
          "estimatedTravelMinutesToNext": 20
        }
      ],
      "recommendedRestaurants": ["Restaurant A", "Cafe B"]
    }
  ],
  "budgetBreakdown": {
    "accommodationTotal": 12000,
    "accommodationNotes": "Explanation of nights x style estimate",
    "foodTotal": 6000,
    "foodNotes": "Meals & cafes estimate",
    "transportationTotal": 5000,
    "transportationNotes": "Transit/transfers estimate",
    "sightseeingTotal": 3000,
    "sightseeingNotes": "Entry tickets & activities",
    "shoppingMiscTotal": 2000,
    "shoppingMiscNotes": "Souvenirs & buffer",
    "savingSuggestions": ["Practical saving tip 1", "Practical saving tip 2"]
  }
}`;
}

export async function generateStructuredTripPlan(
  request: TripRequest,
  focusDayNumber?: number
): Promise<{ payload: AiGeneratedTripPayload; model: string }> {
  const { client, model } = createOpenAIClient();
  const daysCount = Math.max(
    1,
    calculateTripDays(request.departureDate, request.returnDate)
  );

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.7,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are a precise travel planning engine that outputs strictly valid JSON matching the requested schema. Never include markdown fences or commentary outside JSON.",
      },
      {
        role: "user",
        content: buildTripPrompt(request, daysCount, focusDayNumber),
      },
    ],
  });

  const rawContent = completion.choices[0]?.message?.content;
  if (!rawContent) {
    throw new Error("OpenAI returned an empty response. Please try again.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawContent);
  } catch {
    throw new Error(
      "AI response was not valid JSON. Please try generating the trip again."
    );
  }

  const validated = aiGeneratedTripSchema.safeParse(parsedJson);
  if (!validated.success) {
    console.error("AI JSON validation issues:", validated.error.flatten());
    throw new Error(
      "AI returned an incomplete itinerary structure. Please try regenerating."
    );
  }

  return { payload: validated.data, model };
}

export interface AssistantTripContext {
  destination: string;
  startingLocation: string;
  departureDate: string;
  returnDate: string;
  daysCount: number;
  travellers: number;
  totalBudget: number;
  currency: string;
  travelStyle: string;
  interests: string[];
  budgetSummary: {
    totalEstimatedCost: number;
    isOverBudget: boolean;
    remainingBudget: number;
  };
  itinerarySummary: {
    dayNumber: number;
    date: string;
    theme: string;
    areaFocus: string;
    stops: string[];
  }[];
}

export async function generateAssistantAnswer(params: {
  question: string;
  history: { role: "user" | "assistant"; content: string }[];
  tripContext: AssistantTripContext;
}): Promise<{ answer: string; model: string }> {
  const { client, model } = createOpenAIClient();

  const systemPrompt = `You are Wayfinder AI Travel Assistant helping a user refine and prepare for their planned trip.
Answer clearly, concisely, and practically using their current trip context below.
If asked about live prices, exact opening hours, or real-time availability, remind them to verify current details on Google Maps or official venue pages rather than claiming live knowledge.

CURRENT TRIP CONTEXT:
- Destination: ${params.tripContext.destination}
- From: ${params.tripContext.startingLocation}
- Dates: ${params.tripContext.departureDate} to ${params.tripContext.returnDate} (${params.tripContext.daysCount} days)
- Travellers: ${params.tripContext.travellers}
- Budget: ${params.tripContext.totalBudget} ${params.tripContext.currency} (Estimated Cost: ${params.tripContext.budgetSummary.totalEstimatedCost} ${params.tripContext.currency}, Over Budget: ${params.tripContext.budgetSummary.isOverBudget ? "Yes" : "No"})
- Style: ${params.tripContext.travelStyle}
- Interests: ${params.tripContext.interests.join(", ")}
- Planned Itinerary:
${params.tripContext.itinerarySummary
  .map(
    (d) =>
      `  Day ${d.dayNumber} (${d.date}) [${d.areaFocus} - ${d.theme}]: ${d.stops.join(" -> ")}`
  )
  .join("\n")}`;

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.7,
    max_tokens: 700,
    messages: [
      { role: "system", content: systemPrompt },
      ...params.history.slice(-8).map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: "user", content: params.question },
    ],
  });

  const answer = completion.choices[0]?.message?.content?.trim();
  if (!answer) {
    throw new Error("Assistant did not return a response. Please try again.");
  }

  return { answer, model };
}
