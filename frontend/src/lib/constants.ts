// =============================================================================
// OncSim — Constants & Preset Data
// =============================================================================
// Zone: Shell
// Agent: Shell
//
// Literature-based cancer presets, growth model metadata, and default configs.
// =============================================================================

import type {
  CancerPreset,
  ModelInfo,
  SimulationConfig,
  TreatmentConfig,
} from '@/types';

// ---------------------------------------------------------------------------
// Cancer Presets (literature-based values)
// ---------------------------------------------------------------------------

/**
 * Published tumor growth parameters for common cancer types.
 *
 * Sources:
 * - Spratt et al., "Rates of growth of human solid neoplasms," J Surg Oncol, 1996
 * - Weedon-Fekjær et al., "Breast cancer tumor growth estimated through mammography screening data," Breast Cancer Res, 2008
 * - Friberg & Mattson, "On the growth rates of human malignant tumors," J Surg Oncol, 1997
 */
export const CANCER_PRESETS: CancerPreset[] = [
  {
    id: 'breast',
    name: 'Breast Cancer',
    growthRate: 0.012,
    carryingCapacity: 10_000,
    doublingTimeDays: 58,
    description:
      'Most common cancer worldwide. Typically slow-growing with a wide range of subtypes. ' +
      'Ductal carcinoma in situ may take years to become invasive.',
    source:
      'Weedon-Fekjær et al., Breast Cancer Res 2008; Spratt et al., J Surg Oncol 1996',
  },
  {
    id: 'lung',
    name: 'Lung Cancer',
    growthRate: 0.02,
    carryingCapacity: 15_000,
    doublingTimeDays: 35,
    description:
      'Fast-growing with high metabolic demand. Non-small cell lung cancer accounts for ~85% of cases. ' +
      'Rapid doubling time makes early detection critical.',
    source:
      'Friberg & Mattson, J Surg Oncol 1997; Arai et al., Jpn J Clin Oncol 1994',
  },
  {
    id: 'colon',
    name: 'Colorectal Cancer',
    growthRate: 0.015,
    carryingCapacity: 12_000,
    doublingTimeDays: 46,
    description:
      'Moderate growth rate. Often detected late because early-stage tumors are asymptomatic. ' +
      'The adenoma-to-carcinoma sequence typically spans 10–15 years.',
    source:
      'Spratt et al., J Surg Oncol 1996; Bolin et al., Cancer 1983',
  },
  {
    id: 'prostate',
    name: 'Prostate Cancer',
    growthRate: 0.005,
    carryingCapacity: 8_000,
    doublingTimeDays: 139,
    description:
      'Slowest common solid tumor. Many prostate cancers are indolent and may never ' +
      'require treatment. Active surveillance is common for low-risk disease.',
    source:
      'Schmid et al., Urol Oncol 1993; Friberg & Mattson, J Surg Oncol 1997',
  },
];

// ---------------------------------------------------------------------------
// Growth Model Metadata
// ---------------------------------------------------------------------------

/**
 * Descriptive information about each mathematical growth model.
 * Used by ModelSelector and MathExplainer components.
 */
export const GROWTH_MODELS: ModelInfo[] = [
  {
    id: 'exponential',
    name: 'Exponential Growth',
    equation: 'dV/dt = rV',
    description:
      'The tumor grows without limit at a rate proportional to its current size. ' +
      'Every cell divides at the same constant rate, so the tumor doubles in size ' +
      'at regular intervals — like compound interest. This is accurate for very ' +
      'early-stage tumors before they outgrow their blood supply.',
    pros: 'Simple, accurate for early-stage growth, only 1 parameter (r)',
    cons: 'Unrealistic long-term — predicts infinite growth, ignores nutrient limits',
  },
  {
    id: 'logistic',
    name: 'Logistic Growth',
    equation: 'dV/dt = rV(1 − V/K)',
    description:
      'Growth starts exponentially but slows as the tumor approaches a maximum ' +
      'size K (carrying capacity). This models competition for nutrients, oxygen, ' +
      'and space. The growth curve is S-shaped (sigmoidal), with the fastest growth ' +
      'at V = K/2.',
    pros: 'Accounts for resource limits, bounded growth, intuitive S-curve',
    cons: 'Symmetric slowdown around K/2 — real tumors decelerate earlier',
  },
  {
    id: 'gompertz',
    name: 'Gompertz Growth',
    equation: 'dV/dt = rV · ln(K/V)',
    description:
      'Growth rate decreases logarithmically as the tumor enlarges. Small tumors ' +
      'grow fast; large tumors grow very slowly. This asymmetric deceleration ' +
      'matches clinical observations better than logistic growth. Named after ' +
      'Benjamin Gompertz (1825), originally used for actuarial tables.',
    pros: 'Best fit to clinical tumor data, asymmetric deceleration, widely used in oncology',
    cons: 'Harder to parameterize, requires both r and K, sensitive to initial conditions',
  },
];

// ---------------------------------------------------------------------------
// Default Configurations
// ---------------------------------------------------------------------------

/** Default simulation parameters (breast cancer, Gompertz model) */
export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  modelType: 'gompertz',
  cancerPreset: 'breast',
  initialVolume: 1, // 1 mm³ (≈ 10⁶ cells, clinically undetectable)
  growthRate: 0.012,
  carryingCapacity: 10_000,
  timeStepDays: 0.5,
  totalDays: 365,
};

/** Default treatment: none applied */
export const DEFAULT_TREATMENT_CONFIG: TreatmentConfig = {
  type: 'none',
  startDay: 30,
  dosage: 0.5,
  frequency: 21,
  alphaParam: 0.3,
  betaParam: 0.03,
};

// ---------------------------------------------------------------------------
// UI Constants
// ---------------------------------------------------------------------------

/** Conversion factor: cells per mm³ of tumor tissue */
export const CELLS_PER_MM3 = 1_000_000;

/** Slider range limits */
export const PARAMETER_RANGES = {
  initialVolume: { min: 0.1, max: 1000, step: 0.1, unit: 'mm³' },
  growthRate: { min: 0.001, max: 0.1, step: 0.001, unit: '/day' },
  carryingCapacity: { min: 1000, max: 50_000, step: 100, unit: 'mm³' },
  totalDays: { min: 30, max: 1825, step: 1, unit: 'days' },
  timeStepDays: { min: 0.1, max: 2, step: 0.1, unit: 'days' },
  dosage: { min: 0, max: 1, step: 0.05, unit: '' },
  startDay: { min: 0, max: 365, step: 1, unit: 'days' },
  frequency: { min: 1, max: 60, step: 1, unit: 'days' },
} as const;

/** Colors used in charts and visualizations */
export const CHART_COLORS = {
  exponential: '#f59e0b',  // amber
  logistic: '#14b8a6',     // teal
  gompertz: '#8b5cf6',     // purple
  treatment: '#ef4444',    // red
  baseline: '#64748b',     // slate
} as const;
