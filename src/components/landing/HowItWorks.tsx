import { CalendarRange, Compass, MapPinned, SlidersHorizontal } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Share Your Trip Preferences",
    description:
      "Enter your destination, dates, travellers, INR or global budget, travel style, and favorite interests.",
    icon: SlidersHorizontal,
  },
  {
    step: "02",
    title: "AI Designs Your Route",
    description:
      "OpenAI builds a day-by-day plan grouping nearby attractions so you spend more time exploring and less in transit.",
    icon: Compass,
  },
  {
    step: "03",
    title: "Verified via Google Places & Maps",
    description:
      "Recommended spots and restaurants are enriched with real Google ratings, addresses, opening hours, and travel times.",
    icon: MapPinned,
  },
  {
    step: "04",
    title: "Refine Budget & Ask Assistant",
    description:
      "Review category-wise costs, swap days, download your itinerary, or ask the AI assistant to tailor every detail.",
    icon: CalendarRange,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-navy-900/10 bg-white py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
            Simple Workflow
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">
            From Idea to Complete Itinerary in Seconds
          </h2>
          <p className="mt-3 text-sm text-navy-700/80 sm:text-base">
            Designed to replace dozens of open tabs with one structured,
            verifiable travel workspace.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-navy-900/10 bg-sand-50 p-6 transition-shadow hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
                    <Icon className="h-5 w-5 text-brand-100" />
                  </span>
                  <span className="text-sm font-extrabold text-navy-900/25">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-bold text-navy-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-700/80">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
