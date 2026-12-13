// Shared frontend type definitions for OncSim.

// ---------------------------------------------------------------------------
// Enums / Union Types
// ---------------------------------------------------------------------------

/** Available mathematical growth models */
export type GrowthModel = 'exponential' | 'logistic' | 'gompertz';

/** Supported cancer types for preset configurations */
export type CancerType = 'breast' | 'lung' | 'colon' | 'prostate' | 'custom';

/** Available treatment modalities */
export type TreatmentType = 'chemotherapy' | 'radiation' | 'immunotherapy' | 'none';

// ---------------------------------------------------------------------------
// Simulation Configuration
// ---------------------------------------------------------------------------

/**
 * Configuration for a tumor growth simulation run.
 * All volumes are in mm³, rates are per day.
 */
export interface SimulationConfig {
  /** Which ODE growth model to use */
  modelType: GrowthModel;

  /** Cancer type — selects preset parameters or 'custom' for manual entry */
  cancerPreset: CancerType;

  /** Starting tumor volume in mm³ (typical: 1–100 mm³) */
  initialVolume: number;

  /** Intrinsic growth rate r (per day). Higher = faster doubling. */
  growthRate: number;

  /**
   * Carrying capacity K in mm³.
   * Maximum tumor volume under resource constraints.
   * Only used by Logistic and Gompertz models.
   */
  carryingCapacity: number;

  /** Simulation time step Δt in days (typical: 0.5–1.0) */
  timeStepDays: number;

  /** Total simulation duration in days */
  totalDays: number;
}

// ---------------------------------------------------------------------------
// Treatment Configuration
// ---------------------------------------------------------------------------

/**
 * Configuration for a treatment intervention.
 * Treatment is applied starting at `startDay` with the given schedule.
 */
export interface TreatmentConfig {
  /** Treatment modality */
  type: TreatmentType;

  /** Day on which treatment begins */
  startDay: number;

  /** Dosage in arbitrary units (normalized 0–1 for UI) */
  dosage: number;

  /** Days between doses (e.g., 7 = weekly, 21 = every 3 weeks) */
  frequency: number;

  /**
   * Linear-Quadratic model α parameter for radiation.
   * Represents lethal damage per Gy. Typical: 0.1–0.5 Gy⁻¹
   */
  alphaParam?: number;

  /**
   * Linear-Quadratic model β parameter for radiation.
   * Represents sub-lethal damage per Gy². Typical: 0.01–0.05 Gy⁻²
   */
  betaParam?: number;
}

// ---------------------------------------------------------------------------
// Simulation Output
// ---------------------------------------------------------------------------

/**
 * Results from a completed simulation run.
 * Arrays are parallel — timePoints[i] corresponds to volumes[i].
 */
export interface SimulationOutput {
  /** Time points in days (length = totalDays / timeStepDays + 1) */
  timePoints: number[];

  /** Tumor volume at each time point in mm³ */
  volumes: number[];

  /** Estimated cell count at each time point (1 mm³ ≈ 10⁶ cells) */
  cellCounts: number[];

  /** Current tumor volume doubling time in days */
  doublingTime: number;

  /** Human-readable description of current growth phase */
  phaseLabel: string;
}

// ---------------------------------------------------------------------------
// Cancer Preset Data
// ---------------------------------------------------------------------------

/**
 * Literature-based default parameters for a specific cancer type.
 * Used to populate the simulator with realistic starting values.
 */
export interface CancerPreset {
  /** Unique identifier matching CancerType */
  id: CancerType;

  /** Human-readable display name */
  name: string;

  /** Intrinsic growth rate r (per day) from literature */
  growthRate: number;

  /** Carrying capacity K in mm³ */
  carryingCapacity: number;

  /** Literature-reported volume doubling time in days */
  doublingTimeDays: number;

  /** Plain-English description for students */
  description: string;

  /** Citation / data source */
  source: string;
}

// ---------------------------------------------------------------------------
// Growth Model Metadata
// ---------------------------------------------------------------------------

/**
 * Descriptive metadata about a mathematical growth model.
 * Used by MathExplainer and ModelSelector components.
 */
export interface ModelInfo {
  /** Unique identifier matching GrowthModel */
  id: GrowthModel;

  /** Display name */
  name: string;

  /** Equation in LaTeX-style notation (e.g., "dV/dt = rV") */
  equation: string;

  /** Plain-English explanation of what the model does */
  description: string;

  /** Advantage of this model */
  pros: string;

  /** Limitation of this model */
  cons: string;
}
