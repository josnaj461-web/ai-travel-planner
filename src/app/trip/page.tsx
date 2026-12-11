import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TripDashboard } from "@/components/trip/TripDashboard";

export default function TripPage() {
  return (
    <div className="flex min-h-screen flex-col bg-sand-50">
      <Navbar />
      <main className="flex-1">
        <TripDashboard />
      </main>
      <Footer />
    </div>
  );
}
