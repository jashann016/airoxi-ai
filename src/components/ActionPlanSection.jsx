import React from 'react';
import { Sparkles, Clock, ShieldCheck } from 'lucide-react';

/**
 * Displays the GenAI-tailored winter smog daily routine and indoor air hacks.
 */
function ActionPlanSection({ plan, loadingPlan }) {
  return (
    <section className="card" aria-labelledby="plan-heading" aria-live="polite">
      <div className="plan-header">
        <h2 id="plan-heading">
          <Sparkles size={20} aria-hidden="true" /> Tailored Winter Smog Action Plan
        </h2>
        {plan?.poweredBy && <span className="tag">{plan.poweredBy}</span>}
      </div>

      {loadingPlan || !plan ? (
        <p className="muted">Synthesizing tailored smog defense plan...</p>
      ) : (
        <div className="stack">
          <p className="no-margin">{plan.summary}</p>

          <div>
            <h3>
              <Clock size={17} aria-hidden="true" /> Low-Emission Daily Routine
            </h3>
            <div className="stack-compact">
              {plan.dailyRoutine.map((item) => (
                <article key={item.window} className="routine-item">
                  <span className="tag">{item.window}</span>
                  <p className="item-title">{item.action}</p>
                  <p className="item-impact">Impact: {item.impact}</p>
                </article>
              ))}
            </div>
          </div>

          <div>
            <h3>
              <ShieldCheck size={17} aria-hidden="true" /> Indoor Air Quality Hacks
            </h3>
            <div className="stack-compact">
              {plan.indoorHacks.map((hack) => (
                <article key={hack.title} className="hack-item">
                  <span className="tag">{hack.cost}</span>
                  <p className="item-title">{hack.title}</p>
                  <p className="item-detail">{hack.detail}</p>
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
