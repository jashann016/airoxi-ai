import React from 'react';
import { ShieldCheck } from 'lucide-react';

/**
 * Optional Gemini API Key configuration panel stored strictly in sessionStorage.
 */
function SettingsPanel({ apiKeyInput, onKeyChange, onSaveKey, keyStatus }) {
  return (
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
      <form onSubmit={onSaveKey} className="search-row">
        <label htmlFor="gemini-key-input" className="sr-only">
          Gemini API Key
        </label>
        <input
          id="gemini-key-input"
          type="password"
          value={apiKeyInput}
          onChange={(e) => onKeyChange(e.target.value)}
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
  );
}

export default React.memo(SettingsPanel);
