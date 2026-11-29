import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App.jsx';
import ErrorBoundary from '../components/ErrorBoundary.jsx';
import {
  sanitizeInput,
  isValidApiKeyFormat,
  writeSessionApiKey,
  readSessionApiKey,
  clearSessionApiKey,
} from '../utils/security.js';
import { TtlCache } from '../utils/cache.js';
import { calculateImpact, SUSTAINABLE_ACTIONS } from '../utils/impactCalculator.js';
import {
  getAqiSeverity,
  fetchAirQualityByCoords,
  searchCityAirQuality,
  clearAqiCache,
} from '../services/aqiService.js';
import {
  generateTailoredPlan,
  askAirQualityAssistant,
  getActiveApiKey,
  isValidPlanShape,
  clearPlanCache,
} from '../services/geminiService.js';

describe('1. Extreme Security & Adversarial Sanitization', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('strips XSS script tags, null bytes, and control characters', () => {
    const payload =
      '\u0000\u0007<script>fetch("evil.com")</script><img onerror=alert(1)>Delhi\u007F';
    const result = sanitizeInput(payload);
    expect(result).not.toContain('<');
    expect(result).not.toContain('>');
    expect(result).not.toContain('\u0000');
    expect(result).toContain('Delhi');
  });

  it('handles non-string inputs safely without throwing', () => {
    expect(sanitizeInput(null)).toBe('');
    expect(sanitizeInput(undefined)).toBe('');
    expect(sanitizeInput(12345)).toBe('');
    expect(sanitizeInput({ malicious: true })).toBe('');
  });

  it('enforces strict 500-character prompt boundary', () => {
    const payload = 'X'.repeat(1500);
    expect(sanitizeInput(payload).length).toBe(500);
  });

  it('validates and persists Gemini API keys strictly in sessionStorage', () => {
    expect(isValidApiKeyFormat('AIzaSyD1234567890abcdefghijk')).toBe(true);
    expect(isValidApiKeyFormat('AIzaSyShort')).toBe(false);
    expect(isValidApiKeyFormat('sk-openai-12345678901234567890')).toBe(false);
    expect(isValidApiKeyFormat('AIzaSyHas Space In Key 123456')).toBe(false);
    expect(isValidApiKeyFormat(null)).toBe(false);

    writeSessionApiKey('AIzaSyValidTestSessionKey987654');
    expect(readSessionApiKey()).toBe('AIzaSyValidTestSessionKey987654');
    clearSessionApiKey();
    expect(readSessionApiKey()).toBe('');
  });
});

describe('2. Efficiency: TTL + LRU Cache & Deduplication', () => {
  it('returns cached values within TTL and expires stale entries', () => {
    vi.useFakeTimers();
    const cache = new TtlCache(1000, 3);
    cache.set('k1', 'v1');
    expect(cache.get('k1')).toBe('v1');

    vi.advanceTimersByTime(1200);
    expect(cache.get('k1')).toBeNull();
    vi.useRealTimers();
  });

  it('evicts oldest entry when exceeding maxEntries capacity', () => {
    const cache = new TtlCache(60_000, 2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3); // Should evict 'a'
    expect(cache.get('a')).toBeNull();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
  });

  it('deduplicates repeated AQI coordinate fetches via cache', async () => {
    clearAqiCache();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: { us_aqi: 210, pm2_5: 130, pm10: 200, nitrogen_dioxide: 40 },
      }),
    });

    await fetchAirQualityByCoords(28.61, 77.2, 'New Delhi');
    await fetchAirQualityByCoords(28.61, 77.2, 'New Delhi');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});

describe('3. Extreme Impact Calculator & Math Cap', () => {
  it('calculates zero reduction when no actions are selected', () => {
    const res = calculateImpact([], 350);
    expect(res.totalPm25ReductionPct).toBe(0);
    expect(res.estimatedIndoorPm25).toBe(350);
    expect(res.co2SavedKgMonth).toBe(0);
    expect(res.costSavedInrMonth).toBe(0);
  });

  it('compounds all sustainable actions and respects realistic 82% cap', () => {
    const allIds = SUSTAINABLE_ACTIONS.map((a) => a.id);
    const res = calculateImpact(allIds, 400);
    expect(res.totalPm25ReductionPct).toBeLessThanOrEqual(82);
    expect(res.totalPm25ReductionPct).toBeGreaterThan(50);
    expect(res.estimatedIndoorPm25).toBeLessThan(200);
    expect(res.co2SavedKgMonth).toBe(61.5);
    expect(res.costSavedInrMonth).toBe(2800);
  });

  it('ignores unknown/invalid action IDs safely', () => {
    const res = calculateImpact(['non-existent-id', 'wet-mopping'], 100);
    expect(res.totalPm25ReductionPct).toBe(22);
    expect(res.estimatedIndoorPm25).toBe(78);
  });
});

describe('4. AQI Telemetry, Severity Tiers & Offline Resilience', () => {
  beforeEach(() => {
    clearAqiCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('classifies all 6 US AQI severity brackets accurately', () => {
    expect(getAqiSeverity(25).label).toBe('Good');
    expect(getAqiSeverity(85).label).toBe('Moderate');
    expect(getAqiSeverity(130).label).toBe('Unhealthy for Sensitive Groups');
    expect(getAqiSeverity(185).label).toBe('Unhealthy');
    expect(getAqiSeverity(255).label).toBe('Very Unhealthy');
    expect(getAqiSeverity(420).label).toBe('Hazardous');
  });

  it('recovers gracefully with Winter Smog Baseline when network fails', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network offline'));
    const data = await fetchAirQualityByCoords(28.61, 77.2, 'New Delhi');
    expect(data.city).toBe('New Delhi');
    expect(data.aqi).toBe(268);
    expect(data.source).toContain('Fallback');
  });

  it('throws clear error when searched city is not found in geocoding', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    });
    await expect(searchCityAirQuality('AtlantisXYZ')).rejects.toThrow(/not found/i);
  });

  it('rejects empty city search queries', async () => {
    await expect(searchCityAirQuality('   <>  ')).rejects.toThrow(/valid city/i);
  });
});

describe('5. GenAI Gemini Service, Header Auth & Schema Validation', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearPlanCache();
  });

  afterEach(() => {
    sessionStorage.clear();
    clearPlanCache();
    vi.restoreAllMocks();
  });

  it('validates LLM JSON plan schema strictly', () => {
    expect(isValidPlanShape(null)).toBe(false);
    expect(isValidPlanShape({ summary: 'Missing arrays' })).toBe(false);
    expect(
      isValidPlanShape({
        summary: 'Valid',
        dailyRoutine: [{ window: '7AM', action: 'Stay indoors', impact: '35%' }],
        indoorHacks: [{ title: 'Wet mop', cost: 'Zero', detail: 'Mop twice' }],
      })
    ).toBe(true);
  });

  it('generates structured fallback plan when no Gemini key is configured', async () => {
    const telemetry = { city: 'Mohali', aqi: 310, pm25: 220, pm10: 320, no2: 50 };
    const profile = { household: 'asthma', commute: 'car', hasPurifier: false };
    const plan = await generateTailoredPlan(telemetry, profile);

    expect(plan.summary).toContain('Mohali');
    expect(plan.dailyRoutine.length).toBeGreaterThanOrEqual(3);
    expect(plan.indoorHacks.length).toBeGreaterThanOrEqual(3);
    expect(plan.indoorHacks.some((h) => h.title.includes('MERV-13'))).toBe(true);
  });

  it('sends Gemini key via x-goog-api-key header (never URL) and parses JSON', async () => {
    sessionStorage.setItem('airoxi_gemini_key', 'AIzaSyTestLiveKey1234567890123');
    expect(getActiveApiKey()).toBe('AIzaSyTestLiveKey1234567890123');

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: '```json\n{"summary":"Live Gemini Delhi Smog Plan","dailyRoutine":[{"window":"7AM","action":"Stay inside","impact":"-40% PM2.5"}],"indoorHacks":[{"title":"Wet Mop","cost":"Zero Cost","detail":"Mop twice"}],"sustainableAlternatives":[{"swap":"Metro","impact":"-30kg CO2"}]}\n```',
                },
              ],
            },
          },
        ],
      }),
    });

    const plan = await generateTailoredPlan(
      { city: 'Delhi', aqi: 350, pm25: 250, pm10: 360, no2: 60 },
      { household: 'kids-elderly', commute: 'metro', hasPurifier: true }
    );
    expect(plan.summary).toBe('Live Gemini Delhi Smog Plan');
    expect(plan.poweredBy).toContain('Gemini 2.5 Flash');

    const [calledUrl, calledInit] = global.fetch.mock.calls[0];
    expect(calledUrl).not.toContain('AIza');
    expect(calledInit.headers['x-goog-api-key']).toBe('AIzaSyTestLiveKey1234567890123');
  });

  it('handles conversational Q&A safely even with blank or offline state', async () => {
    const telemetry = { city: 'Delhi', aqi: 280, pm25: 190 };
    const profile = { household: 'kids-elderly' };

    const emptyReply = await askAirQualityAssistant('   ', telemetry, profile);
    expect(emptyReply).toContain('Please enter a question');

    const fallbackReply = await askAirQualityAssistant(
      'Can my kid play outside at 5 PM?',
      telemetry,
      profile
    );
    expect(fallbackReply).toContain('Delhi');
    expect(fallbackReply).toContain('1:00 PM');
  });
});

describe('6. Full End-to-End UI User Flows, ErrorBoundary & Accessibility', () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearAqiCache();
    clearPlanCache();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: {
          us_aqi: 315,
          pm2_5: 210.5,
          pm10: 305.0,
          nitrogen_dioxide: 54.0,
          ozone: 29.0,
        },
        results: [
          { name: 'Chandigarh', country: 'India', latitude: 30.73, longitude: 76.77 },
        ],
      }),
    });
  });

  it('catches rendering errors gracefully via ErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenComponent() {
      throw new Error('Simulated crash');
    }

    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Something went wrong/i);
    expect(
      screen.getByRole('button', { name: /Recover Interface/i })
    ).toBeInTheDocument();
    spy.mockRestore();
  });

  it('verifies semantic HTML landmarks and skip-to-content accessibility', async () => {
    render(<App />);
    expect(
      screen.getByRole('link', { name: /Skip to main content/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Low-Emission Daily Routine/i)).toBeInTheDocument();
      expect(screen.getByText(/Sustainable Swaps & Impact/i)).toBeInTheDocument();
    });
  });

  it('supports city search, preset switching, lifestyle updates, and AI Q&A', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Low-Emission Daily Routine/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Mohali / Chandigarh' }));
    await waitFor(() => {
      expect(screen.getByText(/Mohali \/ Chandigarh, India/i)).toBeInTheDocument();
    });

    const purifierBox = screen.getByRole('checkbox', { name: /HEPA Air Purifier/i });
    fireEvent.click(purifierBox);
    await waitFor(() => {
      expect(screen.getByText(/HEPA Filter Pre-Mesh Vacuuming/i)).toBeInTheDocument();
    });

    const qInput = screen.getByLabelText(/Ask a question about winter smog/i);
    fireEvent.change(qInput, { target: { value: 'Should we open windows?' } });
    fireEvent.click(screen.getByRole('button', { name: /Ask AI/i }));

    await waitFor(() => {
      expect(screen.getByText(/AirOXi Guidance/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Configure Gemini Key/i }));
    const keyInput = screen.getByLabelText(/Gemini API Key/i);
    fireEvent.change(keyInput, { target: { value: 'bad-key' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Key/i }));

    expect(screen.getByText(/Invalid Gemini API key format/i)).toBeInTheDocument();
  });
});
