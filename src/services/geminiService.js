/**
 * GenAI Advisory Service powered by Google Gemini 2.5 Flash.
 * Sends API credentials via x-goog-api-key header (never in URL query string),
 * validates JSON schema output, caches responses, and falls back gracefully.
 */

import {
  sanitizeInput,
  isValidApiKeyFormat,
  readSessionApiKey,
} from '../utils/security.js';
import { TtlCache, fetchWithTimeout } from '../utils/cache.js';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const GEMINI_TIMEOUT_MS = 8000;

const planCache = new TtlCache(600_000, 20); // 10-minute TTL
const qaCache = new TtlCache(300_000, 30); // 5-minute TTL

/**
 * Clears cached AI plans and Q&A replies (useful on API key update or testing).
 */
export function clearPlanCache() {
  planCache.clear();
  qaCache.clear();
}

/**
 * Resolves the active Gemini API key from env or sessionStorage.
 * @returns {string}
 */
export function getActiveApiKey() {
  const envKey = import.meta.env?.VITE_GEMINI_API_KEY || '';
  if (isValidApiKeyFormat(envKey)) {
    return envKey.trim();
  }
  return readSessionApiKey();
}

/**
 * Validates that an LLM-parsed action plan matches the expected schema structure.
 * @param {unknown} candidate
 * @returns {boolean}
 */
export function isValidPlanShape(candidate) {
  if (!candidate || typeof candidate !== 'object') return false;
  return (
    typeof candidate.summary === 'string' &&
    Array.isArray(candidate.dailyRoutine) &&
    candidate.dailyRoutine.length > 0 &&
    Array.isArray(candidate.indoorHacks) &&
    candidate.indoorHacks.length > 0
  );
}

/**
 * Shared Gemini REST invocation helper using header-based authentication.
 * @param {string} prompt
 * @param {string} apiKey
 * @param {number} temperature
 * @param {number} maxOutputTokens
 * @returns {Promise<string>}
 */
async function callGemini(prompt, apiKey, temperature, maxOutputTokens) {
  const response = await fetchWithTimeout(
    GEMINI_ENDPOINT,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature, maxOutputTokens },
      }),
    },
    GEMINI_TIMEOUT_MS
  );

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

/**
 * Builds deterministic, context-aware fallback advice when no API key is configured.
 * @param {object} telemetry
 * @param {object} profile
 */
function buildStructuredFallbackPlan(telemetry, profile) {
  const isSevere = telemetry.aqi >= 200;
  const hasSensitive =
    profile.household === 'kids-elderly' || profile.household === 'asthma';

  return {
    summary: `In ${telemetry.city}, current AQI is ${telemetry.aqi} (PM2.5: ${telemetry.pm25} µg/m³). ${
      isSevere
        ? 'Severe winter inversion is trapping pollutants near ground level. Prioritize sealed indoor recovery and zero-combustion habits today.'
        : 'Moderate pollution levels detected. Strategic ventilation and low-emission commuting will keep family exposure minimal.'
    }`,
    dailyRoutine: [
      {
        window: '6:00 AM – 9:30 AM (Peak Inversion)',
        action: hasSensitive
          ? 'Keep windows sealed; avoid outdoor morning walks for children and seniors. Run indoor circulation.'
          : 'Delay outdoor runs; wear an N95 mask if commuting via bike or open transit.',
        impact: 'Avoids 35–40% of peak morning PM2.5 inhalation.',
      },
      {
        window: '1:00 PM – 4:00 PM (Solar Dispersion Window)',
        action:
          'Open cross-ventilating windows for 20 minutes to flush indoor CO2 buildup when sunlight lifts smog.',
        impact: 'Cuts stale indoor VOCs by 45% without peak smog infiltration.',
      },
      {
        window: '6:30 PM – 10:30 PM (Evening Drop)',
        action: `Switch to ${profile.commute === 'car' ? 'metro/carpool' : 'clean indoor cooking with exhaust fan'}. Perform damp-cloth dusting before sleep.`,
        impact:
          'Reduces overnight respiratory irritation and lowers household emissions.',
      },
    ],
    indoorHacks: [
      {
        title: 'Wet-Cloth Door & Window Gasket Seal',
        cost: 'Zero Cost',
        detail:
          'Place rolled damp towels under main door gaps during AQI > 250 evenings to block PM2.5 seepage.',
      },
      {
        title: 'Kitchen Exhaust + Lid-On Simmering',
        cost: 'Zero Cost',
        detail:
          'Always run exhaust fans 5 minutes before and 10 minutes after gas cooking to vent NO2.',
      },
      {
        title: profile.hasPurifier
          ? 'HEPA Filter Pre-Mesh Vacuuming'
          : 'DIY Box-Fan + MERV-13 Filter',
        cost: profile.hasPurifier ? 'Zero Cost' : 'Low Cost (~₹1,200)',
        detail: profile.hasPurifier
          ? 'Vacuum outer pre-filter weekly to maintain 30% higher CADR airflow during winter smog.'
          : 'Strapping a MERV-13 filter to a standard fan captures up to 85% of indoor PM2.5.',
      },
    ],
    sustainableAlternatives: [
      {
        swap: 'Metro / Shared EV Commute vs. Solo Fuel Vehicle',
        impact:
          'Saves ~38.5 kg CO2/month and avoids direct traffic-corridor PM2.5 inhalation.',
      },
      {
        swap: 'Electric Kettle / Induction vs. Open Gas Flame',
        impact:
          'Eliminates indoor NO2 spikes by 65% in poorly ventilated winter kitchens.',
      },
      {
        swap: 'Indoor Nebulized Steam & Hydration vs. Chemical Air Fresheners',
        impact: 'Zero secondary VOC formation while soothing smog-irritated airways.',
      },
    ],
    poweredBy:
      'AirOXi Intelligent Smog Engine (Add Gemini API Key in Settings for Live LLM)',
  };
}

/**
 * Generates a tailored winter smog action plan using Gemini 2.5 Flash with caching.
 * @param {object} telemetry
 * @param {object} profile
 */
export async function generateTailoredPlan(telemetry, profile) {
  const apiKey = getActiveApiKey();
  const cacheKey = `${telemetry.city}:${telemetry.aqi}:${profile.household}:${profile.commute}:${profile.hasPurifier}:${Boolean(apiKey)}`;
  const cached = planCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  if (!apiKey) {
    const fallback = buildStructuredFallbackPlan(telemetry, profile);
    planCache.set(cacheKey, fallback);
    return fallback;
  }

  const prompt = `You are AirOXi AI, an Urban Air Quality & Winter Smog Defense Assistant.
Location: ${sanitizeInput(telemetry.city)}
Live Telemetry: US AQI ${telemetry.aqi}, PM2.5 ${telemetry.pm25} µg/m³, PM10 ${telemetry.pm10} µg/m³, NO2 ${telemetry.no2} µg/m³.
Household Profile: ${sanitizeInput(profile.household)}, Commute: ${sanitizeInput(profile.commute)}, Air Purifier: ${profile.hasPurifier ? 'Yes' : 'No'}.

Return ONLY valid JSON matching this exact structure (no markdown fences):
{
  "summary": "2-sentence location-specific overview",
  "dailyRoutine": [
    { "window": "Time range", "action": "Specific routine step", "impact": "Measurable health/emission impact" }
  ],
  "indoorHacks": [
    { "title": "Hack name", "cost": "Zero Cost or Low Cost", "detail": "Actionable instructions" }
  ],
  "sustainableAlternatives": [
    { "swap": "Old habit vs New habit", "impact": "Direct CO2 or PM2.5 impact" }
  ]
}`;

  try {
    const rawText = await callGemini(prompt, apiKey, 0.4, 1024);
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!isValidPlanShape(parsed)) {
      throw new Error('Invalid plan JSON schema');
    }

    const liveResult = {
      ...parsed,
      poweredBy: 'Google Gemini 2.5 Flash (Live GenAI)',
    };
    planCache.set(cacheKey, liveResult);
    return liveResult;
  } catch {
    return buildStructuredFallbackPlan(telemetry, profile);
  }
}

/**
 * Answers a family's custom question about air quality and smog safety.
 * @param {string} rawQuestion
 * @param {object} telemetry
 * @param {object} profile
 */
export async function askAirQualityAssistant(rawQuestion, telemetry, profile) {
  const question = sanitizeInput(rawQuestion);
  if (!question) {
    return 'Please enter a question about smog, ventilation, commute, or family safety.';
  }

  const apiKey = getActiveApiKey();
  const qaKey = `${telemetry.city}:${telemetry.aqi}:${profile.household}:${question}:${Boolean(apiKey)}`;
  const cachedReply = qaCache.get(qaKey);
  if (cachedReply) {
    return cachedReply;
  }

  if (!apiKey) {
    const fallbackReply =
      `For ${telemetry.city} (AQI ${telemetry.aqi}, PM2.5 ${telemetry.pm25} µg/m³): ` +
      `Regarding "${question}" — during winter smog, keep strenuous outdoor activities between 1:00 PM and 4:00 PM when inversion lifts, ` +
      `wear an N95 mask for commutes, and use damp mopping + exhaust fans indoors. ` +
      `(Tip: Add a free Gemini API Key in Settings for custom conversational GenAI responses.)`;
    qaCache.set(qaKey, fallbackReply);
    return fallbackReply;
  }

  try {
    const prompt = `You are AirOXi AI. City: ${sanitizeInput(telemetry.city)}, AQI: ${telemetry.aqi}, PM2.5: ${telemetry.pm25}, Household: ${sanitizeInput(profile.household)}. Answer concisely in 3-4 practical sentences with clear impact: ${question}`;
    const reply = await callGemini(prompt, apiKey, 0.5, 300);
    const finalReply = reply || 'Unable to generate response. Please try again.';
    qaCache.set(qaKey, finalReply);
    return finalReply;
  } catch {
    return `In ${telemetry.city} (AQI ${telemetry.aqi}), limit outdoor exposure during morning/evening peaks, use N95 masks in transit, and ventilate only mid-afternoon.`;
  }
}
