"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MapPin, ShieldCheck, Sparkles } from "lucide-react";

const QUICK_DESTINATIONS = ["Jaipur, India", "Kyoto, Japan", "Goa, India", "Paris, France"];

export function HeroSection() {
  const router = useRouter();
  const [destination, setDestination] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = destination.trim();
    if (trimmed) {
      router.push(`/plan?destination=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/plan");
    }
  }

  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      {/* Background travel photography with deep navy overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-40"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80')",
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-navy-950/85 via-navy-950/75 to-navy-950"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-brand-100 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-brand-500" />
            <span>OpenAI Itineraries + Verified Google Places &amp; Maps</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Your Next Adventure, Planned by AI
          </h1>

          <p className="mt-5 text-base leading-relaxed text-slate-200 sm:text-lg">
            Turn your destination, dates, budget, and travel style into a
            realistic day-by-day itinerary — complete with real-world restaurant
            ratings, interactive route maps, smart cost breakdowns, and a
            personal AI travel assistant.
          </p>

          <form
            onSubmit={handleSearch}
            className="mx-auto mt-9 flex max-w-2xl flex-col gap-3 rounded-2xl border border-white/15 bg-white/95 p-2.5 shadow-2xl sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-3 px-3 py-2">
              <MapPin className="h-5 w-5 shrink-0 text-brand-600" />
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Where do you want to go? (e.g., Munnar, Tokyo, Rome)"
                aria-label="Destination"
                className="w-full bg-transparent text-sm font-medium text-navy-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
            >
              <span>Plan My Trip</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
            <span className="text-slate-400">Try:</span>
            {QUICK_DESTINATIONS.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() =>
                  router.push(`/plan?destination=${encodeURIComponent(city)}`)
                }
                className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-medium text-white transition-colors hover:bg-white/20"
              >
                {city}
              </button>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              INR &amp; multi-currency budgets
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              Nearby stops grouped by area
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              No invented ratings or hours
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
