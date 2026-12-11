"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import {
  ACCOMMODATION_OPTIONS,
  INTEREST_OPTIONS,
  SUPPORTED_CURRENCIES,
  TRANSPORT_OPTIONS,
  TRAVEL_STYLES,
  calculateTripDays,
  tripRequestSchema,
} from "@/lib/validation";
import type { CurrencyCode, TravelStyle, TripRequest } from "@/types/trip";

const STORAGE_REQUEST_KEY = "wayfinder_last_request";
const STORAGE_PLAN_KEY = "wayfinder_active_plan";

function getDefaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(end.getDate() + 3);
  return {
    departureDate: start.toISOString().slice(0, 10),
    returnDate: end.toISOString().slice(0, 10),
  };
}

interface ConfigStatus {
  openaiConfigured: boolean;
  googlePlacesConfigured: boolean;
  googleMapsBrowserConfigured: boolean;
}

export function TripForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaults = useMemo(() => getDefaultDates(), []);

  const [destination, setDestination] = useState("");
  const [startingLocation, setStartingLocation] = useState("");
  const [departureDate, setDepartureDate] = useState(defaults.departureDate);
  const [returnDate, setReturnDate] = useState(defaults.returnDate);
  const [travellers, setTravellers] = useState<number>(2);
  const [totalBudget, setTotalBudget] = useState<number>(30000);
  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const [travelStyle, setTravelStyle] = useState<TravelStyle>("Comfortable");
  const [interests, setInterests] = useState<string[]>([
    "Culture",
    "Food",
    "Nature",
  ]);
  const [preferredTransport, setPreferredTransport] = useState<string>(
    TRANSPORT_OPTIONS[0]
  );
  const [accommodationPreference, setAccommodationPreference] = useState<string>(
    ACCOMMODATION_OPTIONS[1]
  );
  const [additionalRequirements, setAdditionalRequirements] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStage, setLoadingStage] = useState(
    "Crafting your day-by-day itinerary with OpenAI..."
  );
  const [configStatus, setConfigStatus] = useState<ConfigStatus | null>(null);

  // Check server configuration status (boolean flags only, no secrets)
  useEffect(() => {
    fetch("/api/config-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ConfigStatus | null) => {
        if (data) setConfigStatus(data);
      })
      .catch(() => {});
  }, []);

  // Pre-fill from URL query or previous edit session
  useEffect(() => {
    const destParam = searchParams.get("destination");
    const editMode = searchParams.get("edit") === "true";

    if (editMode) {
      try {
        const saved = localStorage.getItem(STORAGE_REQUEST_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<TripRequest>;
          if (parsed.destination) setDestination(parsed.destination);
          if (parsed.startingLocation)
            setStartingLocation(parsed.startingLocation);
          if (parsed.departureDate) setDepartureDate(parsed.departureDate);
          if (parsed.returnDate) setReturnDate(parsed.returnDate);
          if (parsed.travellers) setTravellers(parsed.travellers);
          if (parsed.totalBudget) setTotalBudget(parsed.totalBudget);
          if (parsed.currency) setCurrency(parsed.currency);
          if (parsed.travelStyle) setTravelStyle(parsed.travelStyle);
          if (parsed.interests?.length) setInterests(parsed.interests);
          if (parsed.preferredTransport)
            setPreferredTransport(parsed.preferredTransport);
          if (parsed.accommodationPreference)
            setAccommodationPreference(parsed.accommodationPreference);
          if (typeof parsed.additionalRequirements === "string") {
            setAdditionalRequirements(parsed.additionalRequirements);
          }
        }
      } catch {
        // Ignore corrupt localStorage
      }
    }

    if (destParam) {
      setDestination(destParam);
    }
  }, [searchParams]);

  const tripDays = calculateTripDays(departureDate, returnDate);

  function toggleInterest(interest: string) {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const payload: TripRequest = {
      destination,
      startingLocation,
      departureDate,
      returnDate,
      travellers: Number(travellers),
      totalBudget: Number(totalBudget),
      currency,
      travelStyle,
      interests,
      preferredTransport,
      accommodationPreference,
      additionalRequirements,
    };

    const validation = tripRequestSchema.safeParse(payload);
    if (!validation.success) {
      setFieldErrors(validation.error.flatten().fieldErrors);
      setSubmitError("Please review the highlighted fields below.");
      return;
    }

    setIsGenerating(true);
    setLoadingStage("Designing your day-by-day itinerary with OpenAI...");

    const stageTimer1 = setTimeout(() => {
      setLoadingStage(
        "Verifying restaurants and attractions via Google Places..."
      );
    }, 3500);
    const stageTimer2 = setTimeout(() => {
      setLoadingStage(
        "Calculating travel routes and assembling budget breakdown..."
      );
    }, 7000);

    try {
      const response = await fetch("/api/generate-trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: validation.data }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        throw new Error(
          data.error || "Unable to generate trip plan. Please try again."
        );
      }

      localStorage.setItem(
        STORAGE_REQUEST_KEY,
        JSON.stringify(validation.data)
      );
      localStorage.setItem(STORAGE_PLAN_KEY, JSON.stringify(data.tripPlan));
      router.push("/trip");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Something went wrong while generating your trip."
      );
    } finally {
      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      setIsGenerating(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI-Powered Personalized Planner</span>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
          Plan Your Trip
        </h1>
        <p className="mt-2 text-sm text-navy-700/80 sm:text-base">
          Tell us where you&apos;re headed, your budget, and how you like to
          travel. We&apos;ll build a complete itinerary verified with Google
          Places.
        </p>
      </div>

      {configStatus && !configStatus.openaiConfigured && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                OpenAI API key is not configured yet
              </p>
              <p className="mt-1 text-amber-800">
                Add <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">OPENAI_API_KEY</code> to{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env.local</code>{" "}
                (and optionally{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">GOOGLE_MAPS_API_KEY</code>{" "}
                +{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>)
                then restart the server to generate live AI itineraries.
              </p>
            </div>
          </div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <p className="font-medium">{submitError}</p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-8 rounded-3xl border border-navy-900/10 bg-white p-6 shadow-card sm:p-8"
      >
        {/* Section 1: Route & Dates */}
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
            <MapPin className="h-5 w-5 text-brand-600" />
            <span>Where &amp; When</span>
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="destination"
                className="block text-sm font-semibold text-navy-900"
              >
                Destination <span className="text-red-500">*</span>
              </label>
              <input
                id="destination"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g., Jaipur, India"
                className="mt-1.5 w-full rounded-xl border border-navy-900/15 bg-sand-50/50 px-4 py-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              {fieldErrors.destination && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.destination[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="startingLocation"
                className="block text-sm font-semibold text-navy-900"
              >
                Starting Location <span className="text-red-500">*</span>
              </label>
              <input
                id="startingLocation"
                type="text"
                value={startingLocation}
                onChange={(e) => setStartingLocation(e.target.value)}
                placeholder="e.g., Kochi, India"
                className="mt-1.5 w-full rounded-xl border border-navy-900/15 bg-sand-50/50 px-4 py-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              {fieldErrors.startingLocation && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.startingLocation[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="departureDate"
                className="block text-sm font-semibold text-navy-900"
              >
                Departure Date <span className="text-red-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <Calendar className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-700/50" />
                <input
                  id="departureDate"
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full rounded-xl border border-navy-900/15 bg-sand-50/50 py-3 pl-10 pr-4 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              {fieldErrors.departureDate && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.departureDate[0]}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="returnDate"
                  className="block text-sm font-semibold text-navy-900"
                >
                  Return Date <span className="text-red-500">*</span>
                </label>
                {tripDays > 0 && (
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                    {tripDays} {tripDays === 1 ? "Day" : "Days"}
                  </span>
                )}
              </div>
              <div className="relative mt-1.5">
                <Calendar className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-700/50" />
                <input
                  id="returnDate"
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full rounded-xl border border-navy-900/15 bg-sand-50/50 py-3 pl-10 pr-4 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              {fieldErrors.returnDate && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.returnDate[0]}
                </p>
              )}
            </div>
          </div>
        </section>

        <hr className="border-navy-900/10" />

        {/* Section 2: Travellers & Budget */}
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
            <Wallet className="h-5 w-5 text-brand-600" />
            <span>Travellers &amp; Budget</span>
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="travellers"
                className="block text-sm font-semibold text-navy-900"
              >
                Number of Travellers <span className="text-red-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <Users className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-700/50" />
                <input
                  id="travellers"
                  type="number"
                  min={1}
                  max={20}
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="w-full rounded-xl border border-navy-900/15 bg-sand-50/50 py-3 pl-10 pr-4 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              {fieldErrors.travellers && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.travellers[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="currency"
                className="block text-sm font-semibold text-navy-900"
              >
                Currency
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 w-full rounded-xl border border-navy-900/15 bg-sand-50/50 px-4 py-3 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="totalBudget"
                className="block text-sm font-semibold text-navy-900"
              >
                Total Trip Budget ({currency}){" "}
                <span className="text-red-500">*</span>
              </label>
              <input
                id="totalBudget"
                type="number"
                min={1}
                step={500}
                value={totalBudget}
                onChange={(e) => setTotalBudget(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-navy-900/15 bg-sand-50/50 px-4 py-3 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              {fieldErrors.totalBudget && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.totalBudget[0]}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6">
            <span className="block text-sm font-semibold text-navy-900">
              Preferred Travel Style
            </span>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
              {TRAVEL_STYLES.map((style) => {
                const selected = travelStyle === style;
                const subtitle =
                  style === "Budget"
                    ? "Hostels, local eateries & public transit"
                    : style === "Comfortable"
                      ? "Well-rated hotels, balanced pace & cafes"
                      : "Premium stays, private transfers & fine dining";
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setTravelStyle(style)}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      selected
                        ? "border-brand-600 bg-brand-50/70 ring-2 ring-brand-500/20"
                        : "border-navy-900/15 bg-white hover:border-navy-900/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-navy-900">
                        {style}
                      </span>
                      {selected && (
                        <CheckCircle2 className="h-4 w-4 text-brand-600" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-navy-700/75">{subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <hr className="border-navy-900/10" />

        {/* Section 3: Interests & Logistics */}
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
            <Compass className="h-5 w-5 text-brand-600" />
            <span>Interests &amp; Preferences</span>
          </h2>

          <div className="mt-5">
            <span className="block text-sm font-semibold text-navy-900">
              Select Your Interests <span className="text-red-500">*</span>
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {INTEREST_OPTIONS.map((interest) => {
                const active = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                      active
                        ? "border-navy-900 bg-navy-900 text-white"
                        : "border-navy-900/15 bg-sand-50 text-navy-800 hover:border-navy-900/35"
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
            {fieldErrors.interests && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {fieldErrors.interests[0]}
              </p>
            )}
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="preferredTransport"
                className="block text-sm font-semibold text-navy-900"
              >
                Preferred Transportation
              </label>
              <select
                id="preferredTransport"
                value={preferredTransport}
                onChange={(e) => setPreferredTransport(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-navy-900/15 bg-sand-50/50 px-4 py-3 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {TRANSPORT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="accommodationPreference"
                className="block text-sm font-semibold text-navy-900"
              >
                Accommodation Preference
              </label>
              <select
                id="accommodationPreference"
                value={accommodationPreference}
                onChange={(e) => setAccommodationPreference(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-navy-900/15 bg-sand-50/50 px-4 py-3 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {ACCOMMODATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5">
            <label
              htmlFor="additionalRequirements"
              className="block text-sm font-semibold text-navy-900"
            >
              Additional Requirements{" "}
              <span className="font-normal text-navy-700/60">(Optional)</span>
            </label>
            <textarea
              id="additionalRequirements"
              rows={3}
              value={additionalRequirements}
              onChange={(e) => setAdditionalRequirements(e.target.value)}
              placeholder="e.g., Vegetarian-friendly restaurants, relaxed mornings, travelling with parents, avoid steep hikes..."
              className="mt-1.5 w-full rounded-xl border border-navy-900/15 bg-sand-50/50 px-4 py-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </section>

        <div className="flex flex-col items-stretch justify-between gap-4 border-t border-navy-900/10 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-navy-700/75">
            {isGenerating
              ? loadingStage
              : "Generates an OpenAI itinerary enriched with Google Places & Routes data."}
          </p>

          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Generating Trip Plan...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Generate My AI Trip</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
