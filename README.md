# AirOXi AI — Urban Air Quality & Winter Smog Assistant

Built for **Build with AI: PromptWars (Challenge 06)** using **Google Antigravity** and **Google Gemini 2.5 Flash**.

## Problem Statement
Severe winter smog and urban air pollution disproportionately impact families, children, and respiratory-sensitive individuals. AirOXi AI bridges real-time telemetry with GenAI-powered, location-specific low-emission daily routines, budget-friendly indoor air quality hacks, and a measurable impact calculator.

## Key Features
- **Live City Air Quality Telemetry:** Integrates with the Open-Meteo Air Quality & Geocoding APIs to fetch real-time US AQI, PM2.5, PM10, and NO2 levels with an offline winter-smog fallback.
- **GenAI Tailored Action Plan (Gemini 2.5 Flash):** Generates time-windowed daily routines and indoor air hacks tailored to household sensitivity, commute mode, and purifier availability.
- **Direct Impact Calculator:** Interactive checklist quantifying PM2.5 exposure reduction (%), estimated indoor PM2.5 (µg/m³), CO2 savings (kg/month), and energy/fuel savings (₹/month).
- **Conversational Smog Q&A:** Context-aware assistant for immediate family safety questions.
- **Security & Accessibility:** Strict input sanitization against XSS/control characters, zero hardcoded secrets, semantic HTML landmarks, ARIA live regions, and keyboard navigation.

## Architecture
```
src/
├── services/
│   ├── aqiService.js        # Open-Meteo live AQI & geocoding + fallback
│   └── geminiService.js     # Gemini 2.5 Flash structured plan & Q&A
├── utils/
│   ├── impactCalculator.js  # Compound PM2.5 & CO2 impact model
│   └── security.js          # Input sanitization & key format validation
├── test/
│   ├── setup.js
│   └── app.test.jsx         # Automated unit & component tests
├── App.jsx
├── main.jsx
└── styles.css
```

## Setup & Local Development
```bash
npm install
cp .env.example .env   # Optional: add VITE_GEMINI_API_KEY
npm run dev
```

## Automated Testing
```bash
npm test
```
