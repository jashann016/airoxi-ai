/**
 * Direct Impact Calculator for Sustainable Choices & Indoor Smog Hacks.
 * Quantifies PM2.5 exposure reduction, CO2 savings, and health/energy benefits.
 */

export const SUSTAINABLE_ACTIONS = [
  {
    id: 'metro-commute',
    title: 'Switch 3 Solo Car/Bike Trips/Week to Metro or Carpool',
    category: 'Low-Emission Routine',
    pm25ReductionPct: 14,
    co2SavedKgMonth: 38.5,
    costSavedInrMonth: 1800,
    explanation:
      'Reduces tailpipe NOx and particulate emissions during peak morning inversion.',
  },
  {
    id: 'wet-mopping',
    title: 'Replace Dry Sweeping with Twice-Daily Wet Mopping',
    category: 'Indoor Air Hack',
    pm25ReductionPct: 22,
    co2SavedKgMonth: 0,
    costSavedInrMonth: 0,
    explanation:
      'Prevents settled PM2.5 dust from re-suspending into breathing zones indoors.',
  },
  {
    id: 'ventilation-window',
    title: 'Ventilate Only During 1:00 PM – 4:00 PM Thermal Window',
    category: 'Low-Emission Routine',
    pm25ReductionPct: 18,
    co2SavedKgMonth: 4.2,
    costSavedInrMonth: 350,
    explanation:
      'Afternoon sunlight breaks thermal inversion, cutting indoor-outdoor smog trapping.',
  },
  {
    id: 'electric-cooking',
    title: 'Use Induction + Exhaust Hood for High-Heat Cooking',
    category: 'Sustainable Alternative',
    pm25ReductionPct: 26,
    co2SavedKgMonth: 16.0,
    costSavedInrMonth: 450,
    explanation:
      'Eliminates indoor NO2 and ultrafine cooking aerosols that rival outdoor smog.',
  },
  {
    id: 'biophilic-plants',
    title: 'Add Areca Palm & Snake Plants + Door Draft Seals',
    category: 'Indoor Air Hack',
    pm25ReductionPct: 10,
    co2SavedKgMonth: 2.8,
    costSavedInrMonth: 200,
    explanation:
      'Seals infiltration cracks and buffers indoor VOCs and overnight CO2 buildup.',
  },
];

/**
 * Calculates cumulative impact metrics from selected sustainable actions.
 * @param {string[]} selectedActionIds - IDs of toggled actions.
 * @param {number} currentPm25 - Current ambient PM2.5 (µg/m³).
 * @returns {{ totalPm25ReductionPct: number, estimatedIndoorPm25: number, co2SavedKgMonth: number, costSavedInrMonth: number }}
 */
export function calculateImpact(selectedActionIds, currentPm25 = 150) {
  const selectedSet = new Set(selectedActionIds);
  const activeActions = SUSTAINABLE_ACTIONS.filter((a) => selectedSet.has(a.id));

  // Compound diminishing reduction capped realistically at 82%
  let remainingExposure = 1;
  let co2SavedKgMonth = 0;
  let costSavedInrMonth = 0;

  for (const action of activeActions) {
    remainingExposure *= 1 - action.pm25ReductionPct / 100;
    co2SavedKgMonth += action.co2SavedKgMonth;
    costSavedInrMonth += action.costSavedInrMonth;
  }

  const rawReductionPct = Math.round((1 - remainingExposure) * 100);
  const totalPm25ReductionPct = Math.min(rawReductionPct, 82);
  const estimatedIndoorPm25 = Number(
    (currentPm25 * (1 - totalPm25ReductionPct / 100)).toFixed(1)
  );

  return {
    totalPm25ReductionPct,
    estimatedIndoorPm25,
    co2SavedKgMonth: Number(co2SavedKgMonth.toFixed(1)),
    costSavedInrMonth,
  };
}
