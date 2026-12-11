import Link from "next/link";
import { Compass } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-navy-900/10 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white">
                <Compass className="h-5 w-5 text-brand-100" />
              </span>
              <span className="text-lg font-bold tracking-tight text-navy-900">
                Wayfinder<span className="text-brand-600">AI</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-navy-700/80">
              An intelligent trip planning platform combining OpenAI itinerary
              generation with Google Places, Google Routes, and interactive maps
              for practical, personalized travel plans.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-navy-700/80">
              <li>
                <Link href="/plan" className="hover:text-brand-600">
                  Create a Trip
                </Link>
              </li>
              <li>
                <Link href="/trip" className="hover:text-brand-600">
                  Trip Dashboard
                </Link>
              </li>
              <li>
                <Link href="/#destinations" className="hover:text-brand-600">
                  Popular Destinations
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-brand-600">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
              Transparency
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-navy-700/80">
              <li>AI costs are planning estimates</li>
              <li>Live venue details via Google Places</li>
              <li>API keys secured server-side</li>
              <li>Built with Next.js &amp; TypeScript</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-navy-900/10 pt-6 text-xs text-navy-700/70 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Wayfinder AI Travel Planner. Portfolio
            &amp; Academic Engineering Project.
          </p>
          <p>Powered by OpenAI API &amp; Google Maps Platform</p>
        </div>
      </div>
    </footer>
  );
}
