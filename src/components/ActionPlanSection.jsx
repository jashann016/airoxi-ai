import React from 'react';
import { Sparkles, Clock, ShieldCheck } from 'lucide-react';

/**
 * Displays the GenAI-tailored winter smog daily routine and indoor air hacks.
 */
function ActionPlanSection({ plan, loadingPlan }) {
  return (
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
                  <p style={{ margin: '0.2rem 0', fontWeight: 600 }}>{item.action}</p>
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
                  <p style={{ margin: '0.2rem 0', fontWeight: 600 }}>{hack.title}</p>
                  <p style={{ margin: 0, fontSize: '0.86rem' }}>{hack.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default React.memo(ActionPlanSection);
