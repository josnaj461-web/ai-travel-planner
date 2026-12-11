import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const DESTINATIONS = [
  {
    name: "Jaipur, India",
    tag: "Heritage & Palaces",
    idealDays: "3–4 Days",
    description:
      "Royal forts, vibrant bazaars, rooftop cafes, and warm Rajasthani hospitality.",
    image:
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Goa, India",
    tag: "Beaches & Cafes",
    idealDays: "4–5 Days",
    description:
      "Sunlit coastal drives, Portuguese-era quarters, seafood shacks, and quiet coves.",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Kyoto, Japan",
    tag: "Culture & Cuisine",
    idealDays: "4–6 Days",
    description:
      "Bamboo groves, historic shrines, matcha teahouses, and walkable lantern districts.",
    image:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Manali, India",
    tag: "Mountains & Adventure",
    idealDays: "4–5 Days",
    description:
      "Pine valleys, riverside trails, Himalayan passes, and cozy mountain cafes.",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Bali, Indonesia",
    tag: "Wellness & Nature",
    idealDays: "5–7 Days",
    description:
      "Terraced rice fields, waterfall hikes, ocean cliffs, and vibrant local markets.",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Paris, France",
    tag: "Art & Gastronomy",
    idealDays: "4–5 Days",
    description:
      "Iconic museums, neighborhood bakeries, Seine walks, and curated evening routes.",
    image:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80",
  },
];

export function PopularDestinations() {
  return (
    <section id="destinations" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
            Curated Inspiration
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">
            Popular Destinations to Plan
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-navy-700/80 sm:text-base">
            Select any destination to pre-fill your trip planner and customize
            dates, budget, and travel style.
          </p>
        </div>
        <Link
          href="/plan"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          <span>Or enter any city worldwide</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {DESTINATIONS.map((dest) => (
          <Link
            key={dest.name}
            href={`/plan?destination=${encodeURIComponent(dest.name)}`}
            className="group overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
          >
            <div className="relative h-52 overflow-hidden bg-navy-900">
              <img
                src={dest.image}
                alt={dest.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium backdrop-blur-sm">
                  {dest.tag}
                </span>
                <span className="text-xs font-semibold text-slate-200">
                  {dest.idealDays}
                </span>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-navy-900 group-hover:text-brand-600">
                  {dest.name}
                </h3>
                <ArrowUpRight className="h-4 w-4 text-navy-700/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600" />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-navy-700/80">
                {dest.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
