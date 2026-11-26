import React from 'react';
import { Leaf } from 'lucide-react';
import { SUSTAINABLE_ACTIONS } from '../utils/impactCalculator.js';

/**
 * Interactive Direct Impact Calculator showing PM2.5, CO2, and cost savings.
 */
function ImpactCalculatorSection({ impact, selectedActions, onToggleAction }) {
  return (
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
                onChange={() => onToggleAction(action.id)}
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
  );
}

export default React.memo(ImpactCalculatorSection);
