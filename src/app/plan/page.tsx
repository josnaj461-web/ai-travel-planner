import { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TripForm } from "@/components/planner/TripForm";

export default function PlanPage() {
  return (
    <div className="flex min-h-screen flex-col bg-sand-50">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-navy-700">
              Loading trip planner...
            </div>
          }
        >
          <TripForm />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
