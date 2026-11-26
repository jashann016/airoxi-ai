import React from 'react';
import { Search } from 'lucide-react';
import { PRESET_CITIES } from '../services/aqiService.js';

/**
 * City search, preset selector, and live AQI telemetry display card.
 */
function AqiTelemetryCard({
  cityQuery,
  onCityQueryChange,
  onCitySearch,
  onSelectPreset,
  loadingAqi,
  aqiError,
  telemetry,
  severity,
}) {
  return (
    <section className="card" aria-labelledby="location-heading">
      <h2 id="location-heading">
        <Search size={18} aria-hidden="true" /> City Air Telemetry
      </h2>

      <form onSubmit={onCitySearch} className="search-row">
        <label htmlFor="city-search" className="sr-only">
          Search your city
        </label>
        <input
          id="city-search"
          type="text"
          value={cityQuery}
          onChange={(e) => onCityQueryChange(e.target.value)}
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
            onClick={() => onSelectPreset(preset)}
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
            <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{telemetry.city}</div>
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
  );
}

export default React.memo(AqiTelemetryCard);
