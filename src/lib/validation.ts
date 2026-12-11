import { z } from "zod";
import type { CurrencyCode, TravelStyle } from "@/types/trip";

export const SUPPORTED_CURRENCIES: {
  code: CurrencyCode;
  symbol: string;
  label: string;
}[] = [
  { code: "INR", symbol: "₹", label: "INR (₹) — Indian Rupee" },
  { code: "USD", symbol: "$", label: "USD ($) — US Dollar" },
  { code: "EUR", symbol: "€", label: "EUR (€) — Euro" },
  { code: "GBP", symbol: "£", label: "GBP (£) — British Pound" },
  { code: "JPY", symbol: "¥", label: "JPY (¥) — Japanese Yen" },
  { code: "AED", symbol: "AED ", label: "AED — UAE Dirham" },
  { code: "SGD", symbol: "S$", label: "SGD (S$) — Singapore Dollar" },
];

export const TRAVEL_STYLES: TravelStyle[] = ["Budget", "Comfortable", "Luxury"];

export const INTEREST_OPTIONS = [
  "Nature",
  "Adventure",
  "History",
  "Food",
  "Shopping",
  "Beaches",
  "Culture",
  "Nightlife",
  "Wellness",
  "Photography",
] as const;

export const TRANSPORT_OPTIONS = [
  "Flexible / Mixed",
  "Public Transit (Metro, Bus, Train)",
  "Rental Car / Private Cab",
  "Flights + Local Transit",
  "Walking & Cycling",
] as const;

export const ACCOMMODATION_OPTIONS = [
  "No Preference",
  "Hotel",
  "Boutique Stay",
  "Hostel",
  "Resort",
  "Homestay / Vacation Rental",
] as const;

export function calculateTripDays(departureDate: string, returnDate: string): number {
  const start = new Date(`${departureDate}T00:00:00`);
  const end = new Date(`${returnDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }
  const diffMs = end.getTime() - start.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

export const tripRequestSchema = z
  .object({
    destination: z
      .string()
      .trim()
      .min(2, "Please enter a valid destination (at least 2 characters).")
      .max(120, "Destination name is too long."),
    startingLocation: z
      .string()
      .trim()
      .min(2, "Please enter your starting city or location.")
      .max(120, "Starting location is too long."),
    departureDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid departure date."),
    returnDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid return date."),
    travellers: z
      .number({ invalid_type_error: "Enter the number of travellers." })
      .int("Travellers must be a whole number.")
      .min(1, "At least 1 traveller is required.")
      .max(20, "Maximum 20 travellers supported per plan."),
    totalBudget: z
      .number({ invalid_type_error: "Enter a valid budget amount." })
      .positive("Budget must be greater than 0.")
      .max(100_000_000, "Budget amount seems unrealistically large."),
    currency: z.enum(["INR", "USD", "EUR", "GBP", "JPY", "AED", "SGD"]),
    travelStyle: z.enum(["Budget", "Comfortable", "Luxury"]),
    interests: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one travel interest.")
      .max(10, "Select up to 10 interests."),
    preferredTransport: z.string().trim().min(2).max(100),
    accommodationPreference: z.string().trim().min(2).max(100),
    additionalRequirements: z.string().trim().max(600).default(""),
  })
  .superRefine((data, ctx) => {
    const days = calculateTripDays(data.departureDate, data.returnDate);
    if (days < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["returnDate"],
        message: "Return date must be on or after the departure date.",
      });
    }
    if (days > 14) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["returnDate"],
        message: "For detailed day-by-day AI itineraries, please choose up to 14 days.",
      });
    }
  });

export const assistantRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Please enter a question for the AI assistant.")
    .max(800, "Question is too long (max 800 characters)."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(16)
    .default([]),
  tripContext: z.object({
    destination: z.string(),
    startingLocation: z.string(),
    departureDate: z.string(),
    returnDate: z.string(),
    daysCount: z.number(),
    travellers: z.number(),
    totalBudget: z.number(),
    currency: z.string(),
    travelStyle: z.string(),
    interests: z.array(z.string()),
    budgetSummary: z.object({
      totalEstimatedCost: z.number(),
      isOverBudget: z.boolean(),
      remainingBudget: z.number(),
    }),
    itinerarySummary: z.array(
      z.object({
        dayNumber: z.number(),
        date: z.string(),
        theme: z.string(),
        areaFocus: z.string(),
        stops: z.array(z.string()),
      })
    ),
  }),
});

/**
 * Schema for structured JSON output returned by OpenAI.
 * Note: OpenAI is explicitly instructed NOT to fabricate ratings, addresses, or hours.
 */
export const aiGeneratedTripSchema = z.object({
  overview: z.object({
    summary: z.string(),
    bestTimeNote: z.string(),
    localTransportTips: z.array(z.string()).min(2),
    accommodationAreas: z
      .array(
        z.object({
          name: z.string(),
          whyStayHere: z.string(),
          priceRangeEstimate: z.string(),
        })
      )
      .min(2),
    localFoodMustTries: z.array(z.string()).min(3),
    packingAndTravelTips: z.array(z.string()).min(3),
  }),
  recommendedPlaces: z
    .array(
      z.object({
        name: z.string(),
        category: z.enum(["attraction", "restaurant", "hidden_gem"]),
        description: z.string(),
        searchQuery: z.string(),
        approxCost: z.number().nonnegative(),
      })
    )
    .min(4),
  itinerary: z
    .array(
      z.object({
        dayNumber: z.number().int().positive(),
        date: z.string(),
        theme: z.string(),
        areaFocus: z.string(),
        stops: z
          .array(
            z.object({
              timeSlot: z.enum(["Morning", "Afternoon", "Evening"]),
              title: z.string(),
              placeName: z.string(),
              description: z.string(),
              estimatedDuration: z.string(),
              estimatedCost: z.number().nonnegative(),
              category: z.enum(["sightseeing", "food", "activity", "transport"]),
              estimatedTravelMinutesToNext: z.number().nonnegative().nullable(),
            })
          )
          .min(2),
        recommendedRestaurants: z.array(z.string()),
      })
    )
    .min(1),
  budgetBreakdown: z.object({
    accommodationTotal: z.number().nonnegative(),
    accommodationNotes: z.string(),
    foodTotal: z.number().nonnegative(),
    foodNotes: z.string(),
    transportationTotal: z.number().nonnegative(),
    transportationNotes: z.string(),
    sightseeingTotal: z.number().nonnegative(),
    sightseeingNotes: z.string(),
    shoppingMiscTotal: z.number().nonnegative(),
    shoppingMiscNotes: z.string(),
    savingSuggestions: z.array(z.string()).min(2),
  }),
});

export type AiGeneratedTripPayload = z.infer<typeof aiGeneratedTripSchema>;
