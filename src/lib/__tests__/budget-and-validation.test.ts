import { describe, expect, it } from "vitest";
import { buildBudgetSummary, formatCurrency } from "../budget";
import {
  aiGeneratedTripSchema,
  assistantRequestSchema,
  calculateTripDays,
  tripRequestSchema,
} from "../validation";

describe("calculateTripDays", () => {
  it("calculates inclusive trip duration correctly", () => {
    expect(calculateTripDays("2026-12-20", "2026-12-23")).toBe(4);
    expect(calculateTripDays("2026-12-20", "2026-12-20")).toBe(1);
    expect(calculateTripDays("2026-12-23", "2026-12-20")).toBe(-2);
  });
});

describe("tripRequestSchema", () => {
  const validPayload = {
    destination: "Jaipur, India",
    startingLocation: "Kochi, India",
    departureDate: "2026-12-20",
    returnDate: "2026-12-23",
    travellers: 2,
    totalBudget: 35000,
    currency: "INR" as const,
    travelStyle: "Comfortable" as const,
    interests: ["Culture", "Food"],
    preferredTransport: "Flexible / Mixed",
    accommodationPreference: "Hotel",
    additionalRequirements: "",
  };

  it("accepts a valid trip request", () => {
    const result = tripRequestSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("rejects return dates earlier than departure dates", () => {
    const result = tripRequestSchema.safeParse({
      ...validPayload,
      returnDate: "2026-12-18",
    });
    expect(result.success).toBe(false);
  });

  it("rejects trips longer than 14 days", () => {
    const result = tripRequestSchema.safeParse({
      ...validPayload,
      departureDate: "2026-12-01",
      returnDate: "2026-12-20",
    });
    expect(result.success).toBe(false);
  });

  it("requires at least one interest", () => {
    const result = tripRequestSchema.safeParse({
      ...validPayload,
      interests: [],
    });
    expect(result.success).toBe(false);
  });
});

describe("buildBudgetSummary & formatCurrency", () => {
  it("computes totals, daily average, percentages, and within-budget status", () => {
    const summary = buildBudgetSummary({
      currency: "INR",
      userBudget: 40000,
      daysCount: 4,
      accommodationTotal: 16000,
      accommodationNotes: "3 nights hotel",
      foodTotal: 8000,
      foodNotes: "Local meals",
      transportationTotal: 6000,
      transportationNotes: "Cabs & auto",
      sightseeingTotal: 4000,
      sightseeingNotes: "Forts & museums",
      shoppingMiscTotal: 2000,
      shoppingMiscNotes: "Souvenirs",
      savingSuggestions: ["Use metro where possible", "Book fort tickets online"],
    });

    expect(summary.totalEstimatedCost).toBe(36000);
    expect(summary.dailyEstimatedCost).toBe(9000);
    expect(summary.remainingBudget).toBe(4000);
    expect(summary.utilizationPercent).toBe(90);
    expect(summary.isOverBudget).toBe(false);
    expect(summary.categories).toHaveLength(5);
    expect(summary.categories[0].percentage).toBe(44);
  });

  it("flags over-budget trips accurately", () => {
    const summary = buildBudgetSummary({
      currency: "INR",
      userBudget: 20000,
      daysCount: 4,
      accommodationTotal: 12000,
      accommodationNotes: "Hotel",
      foodTotal: 6000,
      foodNotes: "Food",
      transportationTotal: 5000,
      transportationNotes: "Transit",
      sightseeingTotal: 2000,
      sightseeingNotes: "Tickets",
      shoppingMiscTotal: 1000,
      shoppingMiscNotes: "Misc",
      savingSuggestions: ["Choose a hostel", "Use public buses"],
    });

    expect(summary.totalEstimatedCost).toBe(26000);
    expect(summary.remainingBudget).toBe(-6000);
    expect(summary.utilizationPercent).toBe(130);
    expect(summary.isOverBudget).toBe(true);
  });

  it("formats INR currency cleanly", () => {
    const formatted = formatCurrency(35000, "INR");
    expect(formatted).toContain("35,000");
    expect(formatted).toContain("₹");
  });
});

describe("assistantRequestSchema & aiGeneratedTripSchema", () => {
  it("validates assistant questions", () => {
    const invalid = assistantRequestSchema.safeParse({
      question: "",
      history: [],
      tripContext: {
        destination: "Goa",
        startingLocation: "Mumbai",
        departureDate: "2026-12-20",
        returnDate: "2026-12-22",
        daysCount: 3,
        travellers: 2,
        totalBudget: 20000,
        currency: "INR",
        travelStyle: "Budget",
        interests: ["Beaches"],
        budgetSummary: {
          totalEstimatedCost: 18000,
          isOverBudget: false,
          remainingBudget: 2000,
        },
        itinerarySummary: [],
      },
    });
    expect(invalid.success).toBe(false);
  });

  it("validates structured AI output shape", () => {
    const sampleAiPayload = {
      overview: {
        summary: "Great 2-day coastal getaway.",
        bestTimeNote: "December offers pleasant weather.",
        localTransportTips: ["Rent a scooter", "Use prepaid taxis"],
        accommodationAreas: [
          {
            name: "Assagao",
            whyStayHere: "Peaceful cafes and central access.",
            priceRangeEstimate: "₹3,500 - ₹6,000/night",
          },
          {
            name: "Panjim",
            whyStayHere: "Walkable heritage streets.",
            priceRangeEstimate: "₹3,000 - ₹5,500/night",
          },
        ],
        localFoodMustTries: ["Fish Thali", "Bebinca", "Poi Bread"],
        packingAndTravelTips: ["Sunscreen", "Light cotton clothes", "Hat"],
      },
      recommendedPlaces: [
        {
          name: "Fort Aguada",
          category: "attraction",
          description: "Historic 17th-century sea fort.",
          searchQuery: "Fort Aguada Goa",
          approxCost: 100,
        },
        {
          name: "Fontainhas",
          category: "hidden_gem",
          description: "Colorful Latin Quarter streets.",
          searchQuery: "Fontainhas Panjim Goa",
          approxCost: 0,
        },
        {
          name: "Vinayak Family Restaurant",
          category: "restaurant",
          description: "Popular Goan seafood spot.",
          searchQuery: "Vinayak Family Restaurant Assagao Goa",
          approxCost: 1200,
        },
        {
          name: "Chapora Fort",
          category: "attraction",
          description: "Scenic sunset viewpoint.",
          searchQuery: "Chapora Fort Goa",
          approxCost: 0,
        },
      ],
      itinerary: [
        {
          dayNumber: 1,
          date: "2026-12-20",
          theme: "North Goa Heritage & Coast",
          areaFocus: "Sinquerim & Candolim",
          stops: [
            {
              timeSlot: "Morning",
              title: "Explore Sea Fort",
              placeName: "Fort Aguada",
              description: "Morning coastal views.",
              estimatedDuration: "1.5 hours",
              estimatedCost: 100,
              category: "sightseeing",
              estimatedTravelMinutesToNext: 20,
            },
            {
              timeSlot: "Afternoon",
              title: "Goan Lunch",
              placeName: "Vinayak Family Restaurant",
              description: "Try authentic fish thali.",
              estimatedDuration: "1.5 hours",
              estimatedCost: 1200,
              category: "food",
              estimatedTravelMinutesToNext: null,
            },
          ],
          recommendedRestaurants: ["Vinayak Family Restaurant"],
        },
      ],
      budgetBreakdown: {
        accommodationTotal: 8000,
        accommodationNotes: "2 nights stay",
        foodTotal: 4000,
        foodNotes: "Meals & cafes",
        transportationTotal: 2000,
        transportationNotes: "Scooter rental & fuel",
        sightseeingTotal: 1000,
        sightseeingNotes: "Entries",
        shoppingMiscTotal: 1000,
        shoppingMiscNotes: "Souvenirs",
        savingSuggestions: ["Book stays early", "Eat at local thali spots"],
      },
    };

    expect(aiGeneratedTripSchema.safeParse(sampleAiPayload).success).toBe(true);
  });
});
