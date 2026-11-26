import React from 'react';
import { MessageSquare, CheckCircle2 } from 'lucide-react';

/**
 * Conversational GenAI smog guidance assistant.
 */
function AiAdvisorSection({ question, onQuestionChange, onAskSubmit, askingAi, answer }) {
  return (
    <section className="card" aria-labelledby="advisor-heading">
      <h2 id="advisor-heading">
        <MessageSquare size={20} aria-hidden="true" /> Ask AirOXi Assistant
      </h2>
      <form onSubmit={onAskSubmit} className="search-row">
        <label htmlFor="ai-question-input" className="sr-only">
          Ask a question about winter smog or air quality
        </label>
        <input
          id="ai-question-input"
          type="text"
          value={question}
          onChange={(e) => onQuestionChange(e.target.value)}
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
  );
}

export default React.memo(AiAdvisorSection);
