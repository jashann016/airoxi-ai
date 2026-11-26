import React, { useEffect, useState } from 'react';
import {
  Wind,
  ShieldCheck,
  Sparkles,
  Leaf,
  MessageSquare,
  Settings,
  Search,
  CheckCircle2,
  Clock,
  Home,
} from 'lucide-react';
import {
  PRESET_CITIES,
  fetchAirQualityByCoords,
  searchCityAirQuality,
  getAqiSeverity,
} from './services/aqiService.js';
import {
  generateTailoredPlan,
  askAirQualityAssistant,
  getActiveApiKey,
} from './services/geminiService.js';
import { SUSTAINABLE_ACTIONS, calculateImpact } from './utils/impactCalculator.js';
import { sanitizeInput, isValidApiKeyFormat } from './utils/security.js';

export default function App() {
  const [cityQuery, setCityQuery] = useState('');
  const [telemetry, setTelemetry] = useState({
    city: 'New Delhi, India',
    aqi: 268,
    pm25: 184.2,
    pm10: 276.0,
    no2: 52.4,
    o3: 31.8,
    source: 'Loading live telemetry...',
    updatedAt: '--:--',
  });
  const [aqiError, setAqiError] = useState('');
  const [loadingAqi, setLoadingAqi] = useState(false);

  const [profile, setProfile] = useState({
    household: 'kids-elderly',
    commute: 'car',
    hasPurifier: false,
  });

  const [plan, setPlan] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(false);

  const [selectedActions, setSelectedActions] = useState([
    'wet-mopping',
    'ventilation-window',
  ]);

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [askingAi, setAskingAi] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [keyStatus, setKeyStatus] = useState('');

  useEffect(() => {
    loadPresetCity(PRESET_CITIES[0]);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function refreshPlan() {
      setLoadingPlan(true);
      const generated = await generateTailoredPlan(telemetry, profile);
      if (!cancelled) {
        setPlan(generated);
        setLoadingPlan(false);
      }
    }
    refreshPlan();
    return () => {
      cancelled = true;
    };
  }, [telemetry, profile]);

  async function loadPresetCity(preset) {
    setLoadingAqi(true);
    setAqiError('');
    const result = await fetchAirQualityByCoords(
      preset.lat,
      preset.lon,
      `${preset.name}, ${preset.country}`
    );
    setTelemetry(result);
    setLoadingAqi(false);
  }

  async function handleCitySearch(e) {
    e.preventDefault();
    const cleaned = sanitizeInput(cityQuery);
    if (!cleaned) {
      setAqiError('Please enter a city name.');
      return;
    }
    setLoadingAqi(true);
    setAqiError('');
    try {
      const result = await searchCityAirQuality(cleaned);
      setTelemetry(result);
    } catch (err) {
      setAqiError(err.message);
    } finally {
      setLoadingAqi(false);
    }
  }

  function toggleAction(id) {
    setSelectedActions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleAskSubmit(e) {
    e.preventDefault();
    const cleaned = sanitizeInput(question);
    if (!cleaned) return;
    setAskingAi(true);
    const reply = await askAirQualityAssistant(cleaned, telemetry, profile);
    setAnswer(reply);
    setAskingAi(false);
  }

  function handleSaveKey(e) {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      sessionStorage.removeItem('airoxi_gemini_key');
      setKeyStatus('Session key cleared.');
      return;
    }
    if (!isValidApiKeyFormat(trimmed)) {
      setKeyStatus('Invalid Gemini API key format (should start with AIza).');
      return;
    }
    sessionStorage.setItem('airoxi_gemini_key', trimmed);
    setApiKeyInput('');
    setKeyStatus('Gemini API key saved securely in sessionStorage.');
    generateTailoredPlan(telemetry, profile).then(setPlan);
  }

  const severity = getAqiSeverity(telemetry.aqi);
  const impact = calculateImpact(selectedActions, telemetry.pm25);
  const hasKey = Boolean(getActiveApiKey());

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="header">
        <div className="container header-inner">
          <div className="brand">
            <Wind size={34} aria-hidden="true" />
            <div>
              <h1>AirOXi AI</h1>
              <p className="brand-sub">
                GenAI Urban Air Quality &amp; Winter Smog Defense Assistant
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowSettings((prev) => !prev)}
            aria-expanded={showSettings}
            aria-controls="genai-settings-panel"
          >
            <Settings size={16} aria-hidden="true" />
            {hasKey ? 'Gemini Live Connected' : 'Configure Gemini Key'}
          </button>
        </div>
      </header>

      <main id="main-content" className="container">
        {showSettings && (
          <section
            id="genai-settings-panel"
            className="card"
            style={{ marginTop: '1.25rem' }}
            aria-label="GenAI Settings"
          >
            <h2>
              <ShieldCheck size={20} aria-hidden="true" /> Gemini API Configuration
            </h2>
            <p className="muted">
              Optional: Enter your Google AI Studio Gemini API key to enable live LLM synthesis. Keys are kept strictly in browser <code>sessionStorage</code> and never persisted to disk.
            </p>
            <form onSubmit={handleSaveKey} className="search-row">
              <label htmlFor="gemini-key-input" className="sr-only">
                Gemini API Key
              </label>
              <input
                id="gemini-key-input"
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIza..."
                autoComplete="off"
              />
              <button type="submit" className="btn btn-primary">
                Save Key
              </button>
            </form>
            {keyStatus && (
              <p role="status" className="muted" style={{ marginTop: '0.5rem' }}>
                {keyStatus}
              </p>
            )}
          </section>
        )}

        <div className="main-grid">
          <aside className="stack" aria-label="Location and Household Controls">
            <section className="card" aria-labelledby="location-heading">
              <h2 id="location-heading">
                <Search size={18} aria-hidden="true" /> City Air Telemetry
              </h2>

              <form onSubmit={handleCitySearch} className="search-row">
                <label htmlFor="city-search" className="sr-only">
                  Search your city
                </label>
                <input
                  id="city-search"
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Enter city (e.g., Delhi, Mohali)"
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loadingAqi}
                  aria-label="Check city air quality"
                >
                  {loadingAqi ? '...' : 'Go'}
                </button>
              </form>

              {aqiError && (
                <p role="alert" className="error-text">
                  {aqiError}
                </p>
              )}

              <div className="chips" role="group" aria-label="Quick city presets">
                {PRESET_CITIES.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    className={`btn btn-chip ${
                      telemetry.city.startsWith(preset.name) ? 'active' : ''
                    }`}
                    onClick={() => loadPresetCity(preset)}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div
                className="aqi-card"
                style={{
                  background: severity.bg,
                  color: severity.color,
                  marginTop: '1rem',
                }}
                aria-live="polite"
              >
                <div className="aqi-score-row">
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                      {telemetry.city}
                    </div>
                    <div className="aqi-number">{telemetry.aqi}</div>
                  </div>
                  <span className="aqi-badge">{severity.label}</span>
                </div>
                <p style={{ margin: '0.6rem 0 0', fontSize: '0.84rem', fontWeight: 600 }}>
                  {severity.advice}
                </p>

                <div className="metrics-mini">
                  <div className="metric-box">
                    <span>PM2.5</span>
                    <strong>{telemetry.pm25}</strong>
                  </div>
                  <div className="metric-box">
                    <span>PM10</span>
                    <strong>{telemetry.pm10}</strong>
                  </div>
                  <div className="metric-box">
                    <span>NO₂</span>
                    <strong>{telemetry.no2}</strong>
                  </div>
                </div>
                <p style={{ margin: '0.55rem 0 0', fontSize: '0.72rem', opacity: 0.85 }}>
                  {telemetry.source} • Updated {telemetry.updatedAt}
                </p>
              </div>
            </section>

            <section className="card" aria-labelledby="lifestyle-heading">
              <h2 id="lifestyle-heading">
                <Home size={18} aria-hidden="true" /> Family &amp; Lifestyle
              </h2>

              <div className="form-group">
                <label htmlFor="household-select">Household Profile</label>
                <select
                  id="household-select"
                  value={profile.household}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, household: e.target.value }))
                  }
                >
                  <option value="kids-elderly">Family with Kids / Elderly</option>
                  <option value="asthma">Asthma / Respiratory Sensitive</option>
                  <option value="working-adult">Working Adult / Student</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="commute-select">Primary Daily Commute</label>
                <select
                  id="commute-select"
                  value={profile.commute}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, commute: e.target.value }))
                  }
                >
                  <option value="car">Car / Two-Wheeler</option>
                  <option value="metro">Metro / Public Transit</option>
                  <option value="wfh">Work / Study from Home</option>
                </select>
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={profile.hasPurifier}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, hasPurifier: e.target.checked }))
                  }
                />
                <span>
                  <strong>We own an indoor HEPA Air Purifier</strong>
                  <br />
                  <small className="muted">
                    Adjusts indoor air hacks to your home equipment
                  </small>
                </span>
              </label>
            </section>
          </aside>

          <div className="stack">
            <section className="card" aria-labelledby="plan-heading" aria-live="polite">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <h2 id="plan-heading">
                  <Sparkles size={20} aria-hidden="true" /> Tailored Winter Smog Action Plan
                </h2>
                {plan?.poweredBy && <span className="tag">{plan.poweredBy}</span>}
              </div>

              {loadingPlan || !plan ? (
                <p className="muted">Synthesizing tailored smog defense plan...</p>
              ) : (
                <div className="stack">
                  <p style={{ margin: 0 }}>{plan.summary}</p>

                  <div>
                    <h3>
                      <Clock size={17} aria-hidden="true" /> Low-Emission Daily Routine
                    </h3>
                    <div className="stack" style={{ gap: '0.75rem' }}>
                      {plan.dailyRoutine.map((item, idx) => (
                        <article key={idx} className="routine-item">
                          <span className="tag">{item.window}</span>
                          <p style={{ margin: '0.2rem 0', fontWeight: 600 }}>
                            {item.action}
                          </p>
                          <p style={{ margin: 0, fontSize: '0.84rem', color: '#0f766e' }}>
                            Impact: {item.impact}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3>
                      <ShieldCheck size={17} aria-hidden="true" /> Indoor Air Quality Hacks
                    </h3>
                    <div className="stack" style={{ gap: '0.75rem' }}>
                      {plan.indoorHacks.map((hack, idx) => (
                        <article key={idx} className="hack-item">
                          <span className="tag">{hack.cost}</span>
                          <p style={{ margin: '0.2rem 0', fontWeight: 600 }}>
                            {hack.title}
                          </p>
                          <p style={{ margin: 0, fontSize: '0.86rem' }}>{hack.detail}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="card" aria-labelledby="impact-heading">
              <h2 id="impact-heading">
                <Leaf size={20} aria-hidden="true" /> Direct Impact Calculator
              </h2>
              <p className="muted">
                Toggle sustainable habits below to see their measurable impact on your
                household&apos;s indoor PM2.5 exposure and monthly carbon footprint.
              </p>

              <div className="impact-grid" aria-live="polite">
                <div className="impact-stat">
                  <strong>-{impact.totalPm25ReductionPct}%</strong>
                  <span>PM2.5 Exposure Drop</span>
                </div>
                <div className="impact-stat">
                  <strong>{impact.estimatedIndoorPm25} µg/m³</strong>
                  <span>Est. Indoor PM2.5</span>
                </div>
                <div className="impact-stat">
                  <strong>{impact.co2SavedKgMonth} kg</strong>
                  <span>CO₂ Saved / Month</span>
                </div>
                <div className="impact-stat">
                  <strong>₹{impact.costSavedInrMonth}</strong>
                  <span>Fuel/Energy Saved</span>
                </div>
              </div>

              <div className="stack" style={{ gap: '0.6rem' }}>
                {SUSTAINABLE_ACTIONS.map((action) => {
                  const checked = selectedActions.includes(action.id);
                  return (
                    <label key={action.id} className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAction(action.id)}
                      />
                      <div>
                        <span className="tag">{action.category}</span>
                        <div style={{ fontWeight: 600, fontSize: '0.93rem' }}>
                          {action.title}
                        </div>
                        <small className="muted">
                          -{action.pm25ReductionPct}% PM2.5 • {action.explanation}
                        </small>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            <section className="card" aria-labelledby="advisor-heading">
              <h2 id="advisor-heading">
                <MessageSquare size={20} aria-hidden="true" /> Ask AirOXi Assistant
              </h2>
              <form onSubmit={handleAskSubmit} className="search-row">
                <label htmlFor="ai-question-input" className="sr-only">
                  Ask a question about winter smog or air quality
                </label>
                <input
                  id="ai-question-input"
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., Is it safe for my 6-year-old to play outside at 5 PM?"
                />
                <button type="submit" className="btn btn-primary" disabled={askingAi}>
                  {askingAi ? 'Thinking...' : 'Ask AI'}
                </button>
              </form>

              {answer && (
                <div className="chat-box" role="status" aria-live="polite">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontWeight: 700,
                      marginBottom: '0.35rem',
                    }}
                  >
                    <CheckCircle2 size={16} color="#0f766e" aria-hidden="true" />
                    AirOXi Guidance
                  </div>
                  <p style={{ margin: 0 }}>{answer}</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <footer className="footer">
        AirOXi AI — Built with Google Antigravity &amp; Gemini API for PromptWars
        Challenge 06 (Urban Air Quality Assistant).
      </footer>
    </>
  );
}
