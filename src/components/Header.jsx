import React from 'react';
import { Wind, Settings } from 'lucide-react';

/**
 * Accessible top navigation header with Gemini settings toggle.
 */
function Header({ hasKey, showSettings, onToggleSettings }) {
  return (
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
          onClick={onToggleSettings}
          aria-expanded={showSettings}
          aria-controls="genai-settings-panel"
        >
          <Settings size={16} aria-hidden="true" />
          {hasKey ? 'Gemini Live Connected' : 'Configure Gemini Key'}
        </button>
      </div>
    </header>
  );
}

export default React.memo(Header);
