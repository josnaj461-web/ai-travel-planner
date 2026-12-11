import Link from "next/link";
import { ArrowRight, Info, Quote } from "lucide-react";

const SAMPLE_TESTIMONIALS = [
  {
    name: "Aarav M. (Sample Persona)",
    trip: "4-Day Jaipur Heritage Trip • ₹24,000 Budget",
    quote:
      "Grouping Amer Fort and Jal Mahal on the same morning saved hours of cab travel, and the budget alert helped us pick great local thali spots.",
  },
  {
    name: "Sneha R. (Sample Persona)",
    trip: "5-Day Kerala Backwaters & Kochi • Comfortable Style",
    quote:
      "Having real Google ratings right next to the AI itinerary made it easy to trust each cafe recommendation without double-checking ten tabs.",
  },
  {
    name: "Rohan K. (Sample Persona)",
    trip: "6-Day Kyoto & Osaka Explorer • Public Transit",
    quote:
      "I asked the AI assistant to make Day 3 more adventurous and vegetarian-friendly, and got clear train-connected alternatives immediately.",
  },
];

export function SampleTestimonials() {
  return (
    <section className="border-t border-navy-900/10 bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <Info className="h-3.5 w-3.5" />
              <span>Sample Showcase Content (Illustrative Examples)</span>
            </div>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-navy-900">
              How Travellers Use Wayfinder AI
            </h2>
          </div>
          <Link
            href="/plan"
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
          >
            <span>Start Planning Free</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-navy-900/10 bg-sand-50 p-6"
            >
              <div>
                <Quote className="h-6 w-6 text-brand-500/70" />
                <p className="mt-4 text-sm leading-relaxed text-navy-800">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>
              <div className="mt-6 border-t border-navy-900/10 pt-4">
                <p className="text-sm font-bold text-navy-900">{item.name}</p>
                <p className="text-xs text-navy-700/75">{item.trip}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
