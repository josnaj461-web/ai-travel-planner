import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Wayfinder AI — Smart AI Travel Planner & Itinerary Builder",
  description:
    "Plan personalized day-by-day trips powered by OpenAI and verified with Google Places, interactive Google Maps, route times, and smart budget tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen flex flex-col font-sans bg-sand-50 text-navy-900">
        {children}
      </body>
    </html>
  );
}
