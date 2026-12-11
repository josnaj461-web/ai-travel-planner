export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "JPY" | "AED" | "SGD";

export type TravelStyle = "Budget" | "Comfortable" | "Luxury";

export type PlaceCategory = "attraction" | "restaurant" | "hidden_gem";

export type TimeSlot = "Morning" | "Afternoon" | "Evening";

export interface TripRequest {
  destination: string;
  startingLocation: string;
  departureDate: string;
  returnDate: string;
  travellers: number;
  totalBudget: number;
  currency: CurrencyCode;
  travelStyle: TravelStyle;
  interests: string[];
  preferredTransport: string;
  accommodationPreference: string;
  additionalRequirements: string;
}

export interface VerifiedPlace {
  id: string;
  name: string;
  category: PlaceCategory;
  description: string;
  searchQuery: string;
  source: "google_places" | "ai_unverified";
  address: string | null;
  rating: number | null;
  userRatingCount: number | null;
  openingHours: string[] | null;
  isOpenNow: boolean | null;
  priceLevel: string | null;
  approxCost: number | null;
  photoUrl: string | null;
  googleMapsUri: string | null;
  lat: number | null;
  lng: number | null;
}

export interface TravelLegInfo {
  durationText: string;
  distanceText: string;
  source: "google_routes" | "ai_estimate" | "unavailable";
}

export interface ItineraryStop {
  id: string;
  timeSlot: TimeSlot;
  title: string;
  placeName: string;
  description: string;
  estimatedDuration: string;
  estimatedCost: number;
  category: "sightseeing" | "food" | "activity" | "transport";
  placeId: string | null;
  travelToNext: TravelLegInfo | null;
}

export interface DayPlan {
  dayNumber: number;
  date: string;
  theme: string;
  areaFocus: string;
  stops: ItineraryStop[];
  recommendedRestaurants: string[];
  estimatedDayCost: number;
  routePolyline: string | null;
}

export type BudgetCategoryName =
  | "Accommodation"
  | "Food"
  | "Transportation"
  | "Sightseeing & Activities"
  | "Shopping & Miscellaneous";

export interface BudgetCategoryBreakdown {
  category: BudgetCategoryName;
  estimatedAmount: number;
  percentage: number;
  notes: string;
}

export interface BudgetSummary {
  currency: CurrencyCode;
  userBudget: number;
  totalEstimatedCost: number;
  dailyEstimatedCost: number;
  remainingBudget: number;
  utilizationPercent: number;
  isOverBudget: boolean;
  categories: BudgetCategoryBreakdown[];
  savingSuggestions: string[];
}

export interface AccommodationAreaSuggestion {
  name: string;
  whyStayHere: string;
  priceRangeEstimate: string;
}

export interface TripOverview {
  summary: string;
  bestTimeNote: string;
  localTransportTips: string[];
  accommodationAreas: AccommodationAreaSuggestion[];
  localFoodMustTries: string[];
  packingAndTravelTips: string[];
}

export interface TripDataSources {
  aiModel: string;
  placesVerifiedCount: number;
  totalPlacesCount: number;
  googlePlacesActive: boolean;
  googleRoutesActive: boolean;
  generatedAt: string;
}

export interface TripPlan {
  id: string;
  createdAt: string;
  request: TripRequest;
  daysCount: number;
  overview: TripOverview;
  destinationCoordinates: { lat: number; lng: number } | null;
  places: VerifiedPlace[];
  itinerary: DayPlan[];
  budget: BudgetSummary;
  dataSources: TripDataSources;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
