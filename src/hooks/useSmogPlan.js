import { useCallback, useEffect, useState } from 'react';
import { generateTailoredPlan } from '../services/geminiService.js';

/**
 * Custom hook orchestrating GenAI smog plan generation for the active city & profile.
 * @param {object} telemetry
 * @param {object} profile
 */
export function useSmogPlan(telemetry, profile) {
  const [plan, setPlan] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(false);

  const reloadPlan = useCallback(async () => {
    setLoadingPlan(true);
    const generated = await generateTailoredPlan(telemetry, profile);
    setPlan(generated);
    setLoadingPlan(false);
  }, [telemetry, profile]);

  useEffect(() => {
    let cancelled = false;
    async function syncPlan() {
      setLoadingPlan(true);
      const generated = await generateTailoredPlan(telemetry, profile);
      if (!cancelled) {
        setPlan(generated);
        setLoadingPlan(false);
      }
    }
    syncPlan();
    return () => {
      cancelled = true;
    };
  }, [telemetry, profile]);

  return { plan, loadingPlan, reloadPlan };
}
