# AirOXi AI — Urban Air Quality & Winter Smog Assistant

Built for **Build with AI: PromptWars (Challenge 06)** using **Google Antigravity** and **Google Gemini 2.5 Flash**.

## Problem Statement
Severe winter smog and urban air pollution disproportionately impact families, children, and respiratory-sensitive individuals. AirOXi AI bridges real-time telemetry with GenAI-powered, location-specific low-emission daily routines, budget-friendly indoor air quality hacks, and a measurable impact calculator.

## Key Features
- **Live City Air Quality Telemetry:** Integrates with Open-Meteo Air Quality & Geocoding APIs with a 5-minute in-memory TTL/LRU cache (`TtlCache`), `AbortController` timeouts, data-driven severity thresholds, and an offline winter-smog fallback.
- **GenAI Tailored Action Plan (Gemini 2.5 Flash):** Uses `x-goog-api-key` header authentication (never URL query params) and schema validation (`isValidPlanShape`) to deliver daily routines, indoor hacks, and sustainable swaps.
- **Direct Impact Calculator:** Interactive checklist quantifying PM2.5 exposure reduction (%), estimated indoor PM2.5 (µg/m³), CO2 savings (kg/month), and energy/fuel savings (₹/month).
- **Conversational Smog Q&A:** Context-aware, cached assistant for immediate family safety questions.
- **Security, Quality & Accessibility:** Strict XSS/control-char sanitization, zero hardcoded secrets, zero inline JSX styles, React `ErrorBoundary`, ESLint + `jsx-a11y` + Prettier compliance, and 21 automated Vitest tests.

## Architecture
```
src/
├── components/
│   ├── ActionPlanSection.jsx        # Memoized GenAI routine, hacks & swaps
│   ├── AiAdvisorSection.jsx         # Memoized conversational smog Q&A
│   ├── AqiTelemetryCard.jsx         # Memoized city search, presets & AQI card
│   ├── ErrorBoundary.jsx            # Production error recovery boundary
│   ├── Header.jsx                   # Memoized semantic header & settings toggle
│   ├── ImpactCalculatorSection.jsx  # Memoized PM2.5/CO2/cost calculator
│   ├── LifestyleForm.jsx            # Memoized family & commute profile form
│   └── SettingsPanel.jsx            # Memoized sessionStorage API key config
├── hooks/
│   ├── useAirQuality.js             # Custom hook for city telemetry & search
│   └── useSmogPlan.js               # Custom hook for GenAI smog action plan
├── services/
│   ├── aqiService.js                # Open-Meteo live AQI, geocoding & cache
│   └── geminiService.js             # Gemini 2.5 Flash header-auth & validation
├── utils/
│   ├── cache.js                     # Generic TTL/LRU cache & timeout fetch
│   ├── impactCalculator.js          # Compound PM2.5 & CO2 impact model
│   └── security.js                  # Input sanitization & session key helpers
├── test/
│   ├── setup.js
│   └── app.test.jsx                 # 21 unit, integration & a11y tests
├── App.jsx                          # Clean state & memoized orchestrator
├── main.jsx
└── styles.css                       # Zero-inline-style semantic CSS
```

## Setup & Verification
```bash
npm install
cp .env.example .env   # Optional: add VITE_GEMINI_API_KEY
npm run lint           # ESLint + jsx-a11y static analysis
npm run format:check   # Prettier formatting check
npm test               # 21 automated Vitest unit & integration tests
npm run build          # Production Vite bundle
```
