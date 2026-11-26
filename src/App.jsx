import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Header from './components/Header.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import AqiTelemetryCard from './components/AqiTelemetryCard.jsx';
import LifestyleForm from './components/LifestyleForm.jsx';
import ActionPlanSection from './components/ActionPlanSection.jsx';
import ImpactCalculatorSection from './components/ImpactCalculatorSection.jsx';
import AiAdvisorSection from './components/AiAdvisorSection.jsx';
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
  clearPlanCache,
} from './services/geminiService.js';
import { calculateImpact } from './utils/impactCalculator.js';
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

  const loadPresetCity = useCallback(async (preset) => {
    setLoadingAqi(true);
    setAqiError('');
    const result = await fetchAirQualityByCoords(
      preset.lat,
      preset.lon,
      `${preset.name}, ${preset.country}`
    );
    setTelemetry(result);
    setLoadingAqi(false);
  }, []);

  useEffect(() => {
    loadPresetCity(PRESET_CITIES[0]);
  }, [loadPresetCity]);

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

  const handleCitySearch = useCallback(
    async (e) => {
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
    },
    [cityQuery]
  );

  const handleProfileChange = useCallback((field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  }, []);

  const toggleAction = useCallback((id) => {
    setSelectedActions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleAskSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      const cleaned = sanitizeInput(question);
      if (!cleaned) return;
      setAskingAi(true);
      const reply = await askAirQualityAssistant(cleaned, telemetry, profile);
      setAnswer(reply);
      setAskingAi(false);
    },
    [question, telemetry, profile]
  );

  const handleSaveKey = useCallback(
    (e) => {
      e.preventDefault();
      const trimmed = apiKeyInput.trim();
      if (!trimmed) {
        sessionStorage.removeItem('airoxi_gemini_key');
        clearPlanCache();
        setKeyStatus('Session key cleared.');
        return;
      }
      if (!isValidApiKeyFormat(trimmed)) {
        setKeyStatus('Invalid Gemini API key format (should start with AIza).');
        return;
      }
      sessionStorage.setItem('airoxi_gemini_key', trimmed);
      clearPlanCache();
      setApiKeyInput('');
      setKeyStatus('Gemini API key saved securely in sessionStorage.');
      generateTailoredPlan(telemetry, profile).then(setPlan);
    },
    [apiKeyInput, telemetry, profile]
  );

  const handleToggleSettings = useCallback(() => {
    setShowSettings((prev) => !prev);
  }, []);

  const severity = useMemo(() => getAqiSeverity(telemetry.aqi), [telemetry.aqi]);
  const impact = useMemo(
    () => calculateImpact(selectedActions, telemetry.pm25),
    [selectedActions, telemetry.pm25]
  );
  const hasKey = Boolean(getActiveApiKey());

  return (
    <ErrorBoundary>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Header
        hasKey={hasKey}
        showSettings={showSettings}
        onToggleSettings={handleToggleSettings}
      />

      <main id="main-content" className="container">
        {showSettings && (
          <SettingsPanel
            apiKeyInput={apiKeyInput}
            onKeyChange={setApiKeyInput}
            onSaveKey={handleSaveKey}
            keyStatus={keyStatus}
          />
        )}

        <div className="main-grid">
          <aside className="stack" aria-label="Location and Household Controls">
            <AqiTelemetryCard
              cityQuery={cityQuery}
              onCityQueryChange={setCityQuery}
              onCitySearch={handleCitySearch}
              onSelectPreset={loadPresetCity}
              loadingAqi={loadingAqi}
              aqiError={aqiError}
              telemetry={telemetry}
              severity={severity}
            />

            <LifestyleForm
              profile={profile}
              onProfileChange={handleProfileChange}
            />
          </aside>

          <div className="stack">
            <ActionPlanSection plan={plan} loadingPlan={loadingPlan} />

            <ImpactCalculatorSection
              impact={impact}
              selectedActions={selectedActions}
              onToggleAction={toggleAction}
            />

            <AiAdvisorSection
              question={question}
              onQuestionChange={setQuestion}
              onAskSubmit={handleAskSubmit}
              askingAi={askingAi}
              answer={answer}
            />
          </div>
        </div>
      </main>

      <footer className="footer">
        AirOXi AI — Built with Google Antigravity &amp; Gemini API for PromptWars
        Challenge 06 (Urban Air Quality Assistant).
      </footer>
    </ErrorBoundary>
  );
}
