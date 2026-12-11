"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  Bot,
  Calendar,
  Check,
  Compass,
  Copy,
  Download,
  Edit3,
  Lightbulb,
  Map,
  Printer,
  RefreshCw,
  Train,
  Users,
  Utensils,
  Wallet,
} from "lucide-react";
import { formatCurrency } from "@/lib/budget";
import { ItineraryView } from "@/components/trip/ItineraryView";
import { PlacesGrid } from "@/components/trip/PlacesGrid";
import { InteractiveMap } from "@/components/trip/InteractiveMap";
import { BudgetPlanner } from "@/components/trip/BudgetPlanner";
import { TravelAssistant } from "@/components/trip/TravelAssistant";
import type { TripPlan, VerifiedPlace } from "@/types/trip";

const STORAGE_PLAN_KEY = "wayfinder_active_plan";

type ActiveTab = "itinerary" | "places" | "map" | "budget" | "assistant";

function buildShareableText(plan: TripPlan): string {
  const lines: string[] = [
    `# ${plan.request.destination} — ${plan.daysCount}-Day AI Travel Plan`,
    `From: ${plan.request.startingLocation}`,
    `Dates: ${plan.request.departureDate} to ${plan.request.returnDate}`,
    `Travellers: ${plan.request.travellers} | Style: ${plan.request.travelStyle}`,
    `Budget: ${formatCurrency(plan.budget.userBudget, plan.budget.currency)} | Estimated: ${formatCurrency(plan.budget.totalEstimatedCost, plan.budget.currency)}`,
    "",
    "## Overview",
    plan.overview.summary,
    "",
    "## Day-by-Day Itinerary",
  ];

  for (const day of plan.itinerary) {
    lines.push(
      `\n### Day ${day.dayNumber} (${day.date}) — ${day.theme} [${day.areaFocus}]`
    );
    for (const stop of day.stops) {
      lines.push(
        `- ${stop.timeSlot}: ${stop.title} @ ${stop.placeName} (${stop.estimatedDuration}, est. ${formatCurrency(stop.estimatedCost, plan.budget.currency)})`
      );
    }
  }

  return lines.join("\n");
}

export function TripDashboard() {
  const [tripPlan, setTripPlan] = useState<TripPlan | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("itinerary");
  const [isRegeneratingTrip, setIsRegeneratingTrip] = useState(false);
  const [regeneratingDay, setRegeneratingDay] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PLAN_KEY);
      if (raw) {
        setTripPlan(JSON.parse(raw) as TripPlan);
      }
    } catch {
      // Ignore corrupt saved state
    } finally {
      setIsLoaded(true);
    }
  }, []);

  async function regeneratePlan(focusDayNumber?: number) {
    if (!tripPlan) return;
    setActionError(null);
    if (focusDayNumber) {
      setRegeneratingDay(focusDayNumber);
    } else {
      setIsRegeneratingTrip(true);
    }

    try {
      const response = await fetch("/api/generate-trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request: tripPlan.request,
          focusDayNumber,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to regenerate itinerary.");
      }

      setTripPlan(data.tripPlan);
      localStorage.setItem(STORAGE_PLAN_KEY, JSON.stringify(data.tripPlan));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not regenerate trip."
      );
    } finally {
      setIsRegeneratingTrip(false);
      setRegeneratingDay(null);
    }
  }

  async function handleCopyItinerary() {
    if (!tripPlan) return;
    try {
      await navigator.clipboard.writeText(buildShareableText(tripPlan));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setActionError("Could not copy to clipboard in this browser.");
    }
  }

  function handleDownloadMarkdown() {
    if (!tripPlan) return;
    const blob = new Blob([buildShareableText(tripPlan)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tripPlan.request.destination
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-itinerary.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleAddPlaces(newPlaces: VerifiedPlace[]) {
    if (!tripPlan) return;
    const existingIds = new Set(tripPlan.places.map((p) => p.id));
    const uniqueNew = newPlaces.filter((p) => !existingIds.has(p.id));
    if (uniqueNew.length === 0) return;

    const updated: TripPlan = {
      ...tripPlan,
      places: [...tripPlan.places, ...uniqueNew],
    };
    setTripPlan(updated);
    localStorage.setItem(STORAGE_PLAN_KEY, JSON.stringify(updated));
  }

  if (!isLoaded) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-navy-700">
        Loading your trip workspace...
      </div>
    );
  }

  if (!tripPlan) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-white">
          <Compass className="h-7 w-7 text-brand-100" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-navy-900">
          No Trip Plan Created Yet
        </h1>
        <p className="mt-2 text-sm text-navy-700/80">
          Start by entering your destination, dates, budget, and interests to
          generate a personalized AI travel plan.
        </p>
        <Link
          href="/plan"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Plan My Trip
        </Link>
      </div>
    );
  }

  const tabs: { id: ActiveTab; label: string; icon: typeof Calendar }[] = [
    { id: "itinerary", label: "Overview & Itinerary", icon: Calendar },
    { id: "places", label: "Places & Dining", icon: Utensils },
    { id: "map", label: "Interactive Map", icon: Map },
    { id: "budget", label: "Smart Budget", icon: Wallet },
    { id: "assistant", label: "AI Assistant", icon: Bot },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header card */}
      <div className="rounded-3xl bg-navy-950 p-6 text-white shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-brand-600/90 px-3 py-1 font-semibold text-white">
                {tripPlan.request.travelStyle} Style
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 font-medium text-slate-200">
                {tripPlan.daysCount} Days
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 font-medium text-slate-200">
                {tripPlan.dataSources.placesVerifiedCount}/
                {tripPlan.dataSources.totalPlacesCount} Places Verified via Google
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {tripPlan.request.destination}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-brand-500" />
                {tripPlan.request.departureDate} → {tripPlan.request.returnDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-brand-500" />
                {tripPlan.request.travellers}{" "}
                {tripPlan.request.travellers === 1 ? "Traveller" : "Travellers"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-brand-500" />
                Budget:{" "}
                {formatCurrency(
                  tripPlan.budget.userBudget,
                  tripPlan.budget.currency
                )}
              </span>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-2.5">
            <Link
              href="/plan?edit=true"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Preferences</span>
            </Link>

            <button
              type="button"
              disabled={isRegeneratingTrip || regeneratingDay !== null}
              onClick={() => regeneratePlan()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  isRegeneratingTrip ? "animate-spin" : ""
                }`}
              />
              <span>
                {isRegeneratingTrip ? "Regenerating..." : "Regenerate Trip"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyItinerary}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-700"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {actionError}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="no-print mt-6 flex gap-2 overflow-x-auto border-b border-navy-900/10 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                active
                  ? "bg-navy-900 text-white shadow-sm"
                  : "bg-white text-navy-800 hover:bg-sand-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "itinerary" && (
          <div className="space-y-8">
            {/* Overview Brief */}
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-navy-900/10 bg-white p-6 shadow-card lg:col-span-2">
                <h2 className="text-lg font-bold text-navy-900">
                  Destination Overview
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-navy-700/85">
                  {tripPlan.overview.summary}
                </p>
                <p className="mt-3 rounded-xl bg-brand-50 px-4 py-2.5 text-xs font-medium text-brand-700">
                  Seasonal Note: {tripPlan.overview.bestTimeNote}
                </p>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-900">
                      <Train className="h-4 w-4 text-brand-600" />
                      Getting Around
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-navy-700/85">
                      {tripPlan.overview.localTransportTips.map((tip, i) => (
                        <li key={i}>• {tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-900">
                      <Utensils className="h-4 w-4 text-brand-600" />
                      Local Foods to Try
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tripPlan.overview.localFoodMustTries.map((dish) => (
                        <span
                          key={dish}
                          className="rounded-full bg-sand-100 px-2.5 py-1 text-xs font-medium text-navy-800"
                        >
                          {dish}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-navy-900">
                    <BedDouble className="h-4 w-4 text-brand-600" />
                    Recommended Areas to Stay
                  </h3>
                  <div className="mt-3 space-y-3">
                    {tripPlan.overview.accommodationAreas.map((area) => (
                      <div
                        key={area.name}
                        className="rounded-xl bg-sand-50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-navy-900">
                            {area.name}
                          </span>
                          <span className="font-semibold text-brand-700">
                            {area.priceRangeEstimate}
                          </span>
                        </div>
                        <p className="mt-1 text-navy-700/80">
                          {area.whyStayHere}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-navy-900">
                    <Lightbulb className="h-4 w-4 text-brand-600" />
                    Packing &amp; Travel Tips
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-navy-700/85">
                    {tripPlan.overview.packingAndTravelTips.map((tip, idx) => (
                      <li key={idx}>• {tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <ItineraryView
              itinerary={tripPlan.itinerary}
              places={tripPlan.places}
              currency={tripPlan.budget.currency}
              regeneratingDay={regeneratingDay}
              onRegenerateDay={(dayNum) => regeneratePlan(dayNum)}
            />
          </div>
        )}

        {activeTab === "places" && (
          <PlacesGrid
            places={tripPlan.places}
            destination={tripPlan.request.destination}
            currency={tripPlan.budget.currency}
            googlePlacesActive={tripPlan.dataSources.googlePlacesActive}
            onAddPlaces={handleAddPlaces}
          />
        )}

        {activeTab === "map" && (
          <InteractiveMap
            destination={tripPlan.request.destination}
            destinationCoordinates={tripPlan.destinationCoordinates}
            places={tripPlan.places}
            itinerary={tripPlan.itinerary}
          />
        )}

        {activeTab === "budget" && (
          <BudgetPlanner
            budget={tripPlan.budget}
            daysCount={tripPlan.daysCount}
            travellers={tripPlan.request.travellers}
            onAskAssistantToOptimize={(prompt) => {
              setQueuedPrompt(prompt);
              setActiveTab("assistant");
            }}
          />
        )}

        {activeTab === "assistant" && (
          <TravelAssistant
            tripPlan={tripPlan}
            queuedPrompt={queuedPrompt}
            onClearQueuedPrompt={() => setQueuedPrompt(null)}
          />
        )}
      </div>
    </div>
  );
}
