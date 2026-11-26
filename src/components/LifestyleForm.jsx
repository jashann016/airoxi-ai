import React from 'react';
import { Home } from 'lucide-react';

/**
 * Family sensitivity, commute mode, and indoor equipment selector.
 */
function LifestyleForm({ profile, onProfileChange }) {
  return (
    <section className="card" aria-labelledby="lifestyle-heading">
      <h2 id="lifestyle-heading">
        <Home size={18} aria-hidden="true" /> Family &amp; Lifestyle
      </h2>

      <div className="form-group">
        <label htmlFor="household-select">Household Profile</label>
        <select
          id="household-select"
          value={profile.household}
          onChange={(e) => onProfileChange('household', e.target.value)}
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
          onChange={(e) => onProfileChange('commute', e.target.value)}
        >
          <option value="car">Car / Two-Wheeler</option>
          <option value="metro">Metro / Public Transit</option>
          <option value="wfh">Work / Study from Home</option>
        </select>
      </div>

      <div className="checkbox-row">
        <input
          id="hepa-purifier-checkbox"
          type="checkbox"
          checked={profile.hasPurifier}
          onChange={(e) => onProfileChange('hasPurifier', e.target.checked)}
        />
        <label htmlFor="hepa-purifier-checkbox">
          <strong>We own an indoor HEPA Air Purifier</strong>
          <br />
          <small className="muted">
            Adjusts indoor air hacks to your home equipment
          </small>
        </label>
      </div>
    </section>
  );
}

export default React.memo(LifestyleForm);
