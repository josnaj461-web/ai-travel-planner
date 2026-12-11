# Wayfinder AI — AI-Powered Travel Planner

An intelligent, full-stack travel planning web application built with **Next.js**, **TypeScript**, **Tailwind CSS**, **OpenAI API**, and **Google Maps Platform**.

---

## Project Overview

**Wayfinder AI** helps travellers turn high-level trip preferences—destination, dates, budget (with INR default), travel style, and interests—into a complete, structured travel plan. It combines **OpenAI structured itinerary generation** with **Google Places API (New)**, **Google Routes API**, and **Interactive Google Maps** so recommendations are grounded in real-world place data rather than fabricated ratings or addresses.

---

## Problem Statement

Planning a multi-day trip typically requires juggling dozens of browser tabs: blogs for attractions, maps to check distances, review sites for restaurants, spreadsheets for budgets, and notes for packing. Generic AI chatbots can suggest ideas, but they often list places out of geographical order, omit realistic travel times, or hallucinate ratings and opening hours.

---

## Objectives

1. Generate personalized, geographically grouped day-by-day itineraries tailored to user dates, budget, and travel style.
2. Enrich and verify AI-recommended attractions and restaurants with real-world details (ratings, addresses, opening hours, photos, coordinates) via **Google Places API**.
3. Compute realistic stop-to-stop travel times and route polylines via **Google Routes API** and display them on an **Interactive Google Map**.
4. Provide a **Smart Budget Planner** with category-wise breakdowns, utilization bars, and over-budget warnings.
5. Include a context-aware **AI Travel Assistant** for follow-up modifications, packing lists, and cost-saving tips.
6. Keep all secret API keys strictly on the server side.

---

## Key Features

- **Modern Landing Page**: Hero search bar, curated popular destinations, workflow overview, feature highlights, and clearly labeled sample showcase testimonials.
- **Validated Trip Creation Form (`/plan`)**: Supports destination, starting location, date range (1–14 days), number of travellers, multi-currency budget (`INR` default), travel style (`Budget`, `Comfortable`, `Luxury`), multi-select interests, transport, accommodation preferences, and custom notes.
- **AI Itinerary Builder (`/api/generate-trip`)**: Generates structured JSON itineraries via OpenAI (`gpt-4o-mini` default), validated with Zod schemas.
- **Day-by-Day Itinerary View**: Morning, Afternoon, and Evening blocks grouped by neighborhood, estimated durations, activity costs, and per-day or full-trip regeneration.
- **Verified Places & Dining Cards**: Displays Google rating, review count, address, opening hours, photos (via secure server-side image proxy `/api/places/photo`), and direct Google Maps links. Clearly indicates when live data is unavailable.
- **Interactive Google Maps**: Numbered markers, clickable info windows, day-by-day route filtering, and route polylines.
- **Smart Budget Planner**: Tracks Accommodation, Food, Transportation, Sightseeing, and Shopping/Misc against your target budget with over-budget warnings.
- **AI Travel Assistant (`/api/assistant`)**: Context-aware chat for swapping activities, finding cheaper restaurants, or packing advice.
- **Export & Print**: Copy itinerary as Markdown, download `.md` file, or print/save as PDF.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| AI Generation & Assistant | OpenAI API (`openai` SDK + Zod validation) |
| Places & Venue Details | Google Places API (New) |
| Travel Times & Routes | Google Routes API (v2 `computeRoutes`) |
| Interactive Maps | Google Maps JavaScript API (`@googlemaps/js-api-loader`) |
| Testing | Vitest |
| Deployment | Vercel |

---

## Screenshots

> Add screenshots of your running app in `docs/screenshots/` after starting the local server:
> - Landing Page (`Home`)
> - Trip Creation Form (`/plan`)
> - Day-by-Day Itinerary & Interactive Google Map (`/trip`)
> - Smart Budget Planner & AI Travel Assistant (`/trip`)

---

## Folder Structure

```text
ai-travel-planner/
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── README.md
└── src/
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx                     # Landing page
    │   ├── plan/page.tsx                # Trip creation page
    │   ├── trip/page.tsx                # Trip results dashboard
    │   └── api/
    │       ├── assistant/route.ts       # Contextual AI assistant endpoint
    │       ├── config-status/route.ts   # Safe boolean API key status check
    │       ├── generate-trip/route.ts   # Main AI + Places + Routes pipeline
    │       ├── places/route.ts          # Live Google Places search endpoint
    │       ├── places/photo/route.ts    # Server-side photo proxy (hides key)
    │       └── routes/route.ts          # Google Routes API endpoint
    ├── components/
    │   ├── landing/                     # Hero, destinations, how-it-works, features
    │   ├── layout/                      # Navbar & Footer
    │   ├── planner/                     # TripForm
    │   └── trip/                        # Dashboard, Itinerary, Places, Map, Budget, Assistant
    ├── lib/
    │   ├── __tests__/                   # Unit tests for budget & validation
    │   ├── budget.ts                    # Budget calculations & currency formatting
    │   ├── env.ts                       # Server-side env readers
    │   ├── google-places.ts             # Google Places API (New) client
    │   ├── google-routes.ts             # Google Routes API (v2) client
    │   ├── openai.ts                    # OpenAI trip & assistant generators
    │   └── validation.ts                # Zod schemas for requests & AI output
    └── types/
        └── trip.ts                      # Shared TypeScript interfaces
```

---

## Installation & Local Setup

### 1. Prerequisites

- **Node.js 20+** and **npm**
- An **OpenAI API key** ([platform.openai.com](https://platform.openai.com/api-keys))
- A **Google Cloud project** with billing enabled for Google Maps Platform

### 2. Clone and Install Dependencies

```bash
git clone https://github.com/josnaj461-web/ai-travel-planner.git
cd ai-travel-planner
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```env
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_MODEL=gpt-4o-mini
GOOGLE_MAPS_API_KEY=your-google-maps-server-key
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-browser-key
```

#### Free No-Credit-Card AI Option (Optional)

The backend uses the official OpenAI SDK and also supports an optional `OPENAI_BASE_URL` for free-tier OpenAI-compatible endpoints (no credit card required for testing):

- **Google AI Studio (Gemini Free Tier)**: Get a free key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and set:
  ```env
  OPENAI_API_KEY=your-google-ai-studio-key
  OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
  OPENAI_MODEL=gemini-flash-lite-latest
  ```
- **Groq (Free Tier)**: Get a free key at [console.groq.com/keys](https://console.groq.com/keys) and set:
  ```env
  OPENAI_API_KEY=your-groq-key
  OPENAI_BASE_URL=https://api.groq.com/openai/v1
  OPENAI_MODEL=llama-3.3-70b-versatile
  ```

If Google Maps keys are not configured yet, the Interactive Map automatically shows a free OpenStreetMap preview centered via Open-Meteo geocoding (while clearly indicating that live Google Places verification is inactive).

> **Security Note:** Never commit `.env` or `.env.local` to GitHub. `OPENAI_API_KEY` and `GOOGLE_MAPS_API_KEY` are read **only** on the server.

### 4. Google Cloud API Configuration

In Google Cloud Console, enable these 3 APIs:
1. **Places API (New)** — used server-side with `GOOGLE_MAPS_API_KEY`
2. **Routes API** — used server-side with `GOOGLE_MAPS_API_KEY`
3. **Maps JavaScript API** — used in the browser with `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`

**Recommended Key Restrictions:**
- Restrict `GOOGLE_MAPS_API_KEY` by API (Places API New + Routes API) and server IP when deployed.
- Restrict `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` by **HTTP Referrer** (e.g., `http://localhost:3000/*` and `https://your-app.vercel.app/*`) and limit it strictly to **Maps JavaScript API**.

### 5. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Run Tests, Typecheck, and Production Build

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

---

## Deployment Instructions (Vercel)

1. Push this repository to GitHub (`main` branch).
2. Go to [vercel.com](https://vercel.com) and click **Add New → Project**.
3. Import the `ai-travel-planner` repository.
4. Add the following **Environment Variables** in Vercel Project Settings:
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (e.g., `gpt-4o-mini`)
   - `GOOGLE_MAPS_API_KEY`
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
5. Click **Deploy**.
6. Once deployed, add your `https://<your-project>.vercel.app/*` domain to your `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` HTTP referrer allowlist in Google Cloud Console.

---

## Future Improvements

- User accounts and cloud trip persistence (PostgreSQL / Supabase / Prisma).
- Collaborative trip editing with shareable read-only links.
- Flight & hotel price API integration for live booking comparisons.
- Multi-city route optimization and calendar (`.ics`) export.

---

## Author & Version

- **Author:** Josna John ([@josnaj461-web](https://github.com/josnaj461-web))
- **Version:** `0.1.0`
- **Live Website:** [https://ai-travel-planner-theta-five.vercel.app](https://ai-travel-planner-theta-five.vercel.app)
- **GitHub Repository:** [https://github.com/josnaj461-web/ai-travel-planner](https://github.com/josnaj461-web/ai-travel-planner)
