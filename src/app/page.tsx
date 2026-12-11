import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/landing/HeroSection";
import { PopularDestinations } from "@/components/landing/PopularDestinations";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FeatureHighlights } from "@/components/landing/FeatureHighlights";
import { SampleTestimonials } from "@/components/landing/SampleTestimonials";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <PopularDestinations />
        <HowItWorks />
        <FeatureHighlights />
        <SampleTestimonials />
      </main>
      <Footer />
    </div>
  );
}
