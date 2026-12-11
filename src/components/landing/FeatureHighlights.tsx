import {
  Bot,
  CalendarCheck,
  Map,
  ShieldAlert,
  Utensils,
  Wallet,
} from "lucide-react";

const FEATURES = [
  {
    title: "Structured Day-by-Day Plans",
    description:
      "Morning, afternoon, and evening blocks organized around neighborhood zones with realistic durations.",
    icon: CalendarCheck,
  },
  {
    title: "Real Google Places Verification",
    description:
      "Attractions and restaurants are fetched through Google Places API for actual addresses, ratings, and hours.",
    icon: Utensils,
  },
  {
    title: "Interactive Google Maps & Routes",
    description:
      "Explore every stop on an interactive map with markers, route polylines, and estimated travel times.",
    icon: Map,
  },
  {
    title: "Smart Budget Planner",
    description:
      "Track stay, food, transit, and activities against your budget with warnings and practical savings tips.",
    icon: Wallet,
  },
  {
    title: "Context-Aware AI Assistant",
    description:
      "Ask packing questions, swap Day 2 activities, or request cheaper local eateries using your trip context.",
    icon: Bot,
  },
  {
    title: "Honest Data & Server Security",
    description:
      "Estimated costs are clearly labeled, unavailable venue data is never fabricated, and API keys stay server-side.",
    icon: ShieldAlert,
  },
];

export function FeatureHighlights() {
  return (
    <section
      id="features"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
          Built for Real Trips
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">
          Everything You Need in One Travel Dashboard
        </h2>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feat) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.title}
              className="rounded-2xl border border-navy-900/10 bg-white p-6 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-navy-900">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-700/80">
                {feat.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
