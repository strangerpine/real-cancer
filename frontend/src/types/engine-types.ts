/**
 * Core types for the tumor growth simulation engine.
 * These types model cancer biology, treatment protocols, and simulation parameters.
 */

/**
 * A single data point in the simulation output.
 * Represents the tumor state at a specific time.
 */
export interface SimulationDataPoint {
  /** Time in days since simulation start */
  t: number;
  /** Tumor volume in mm³ */
  y: number;
}

/**
 * Growth model types available for tumor simulation.
 * Each model captures different biological behaviors:
 * - exponential: Unlimited growth (early-stage tumors)
 * - logistic: Growth limited by carrying capacity (resource constraints)
 * - gompertz: Decelerating growth rate (most realistic for solid tumors)
 */
export type ModelType = 'exponential' | 'logistic' | 'gompertz';

/**
 * Phase labels describing the current state of tumor growth.
 * Based on the classic tumor growth curve phases.
 */
export type PhaseLabel =
  | 'Lag Phase'           // Initial slow growth, tumor establishing
  | 'Exponential Growth'  // Rapid unrestricted growth
  | 'Linear Growth'       // Intermediate growth rate
  | 'Plateau'             // Growth arrested, carrying capacity reached
  | 'Regression';         // Tumor shrinking (treatment effect)

/**
 * Cancer types with associated biological parameters.
 */
export type CancerType =
  | 'breast'
  | 'lung'
  | 'colon'
  | 'prostate'
  | 'pancreatic'
  | 'melanoma'
  | 'glioblastoma'
  | 'leukemia';

/**
 * Treatment modality types.
 */
export type TreatmentType = 'radiation' | 'chemotherapy' | 'immunotherapy';

/**
 * Configuration for running a tumor growth simulation.
 */
export interface SimulationConfig {
  /** Growth model to use */
  modelType: ModelType;
  /** Initial tumor volume in mm³ */
  initialVolume: number;
  /** Intrinsic growth rate (per day) */
  growthRate: number;
  /** Carrying capacity in mm³ (used by logistic and Gompertz models) */
  carryingCapacity: number;
  /** Time step for numerical integration (days) */
  timeStep: number;
  /** Total simulation duration (days) */
  totalDays: number;
}

/**
 * Output from a tumor growth simulation.
 */
export interface SimulationOutput {
  /** Array of time-volume data points */
  data: SimulationDataPoint[];
  /** Current doubling time in days (time for tumor to double in volume) */
  doublingTime: number;
  /** Current phase of tumor growth */
  phaseLabel: PhaseLabel;
  /** The model type used for this simulation */
  modelType: ModelType;
  /** Final tumor volume in mm³ */
  finalVolume: number;
}

/**
 * Configuration for radiation therapy.
 * Based on the Linear-Quadratic (LQ) model of cell survival.
 */
export interface RadiationConfig {
  type: 'radiation';
  /** Alpha parameter: linear component of cell kill (Gy⁻¹) */
  alpha: number;
  /** Beta parameter: quadratic component of cell kill (Gy⁻²) */
  beta: number;
  /** Dose per fraction in Gray (Gy) */
  dosePerFraction: number;
  /** Number of fractions (treatment sessions) */
  fractions: number;
  /** Day to start treatment */
  startDay: number;
  /** Days between fractions */
  frequency: number;
}

/**
 * Configuration for chemotherapy.
 * Based on the log-kill hypothesis of drug action.
 */
export interface ChemotherapyConfig {
  type: 'chemotherapy';
  /** Fraction of cells killed per dose (0-1) */
  killFraction: number;
  /** Drug dosage (arbitrary units) */
  dosage: number;
  /** Number of treatment cycles */
  cycles: number;
  /** Day to start treatment */
  startDay: number;
  /** Days between cycles */
  frequency: number;
}

/**
 * Configuration for immunotherapy.
 * Models immune system enhancement against tumor cells.
 */
export interface ImmunotherapyConfig {
  type: 'immunotherapy';
  /** Enhanced immune kill rate (per day) */
  immuneKillRate: number;
  /** Half-maximal saturation constant (mm³) - Michaelis-Menten kinetics */
  halfMaxConstant: number;
  /** Day to start treatment */
  startDay: number;
  /** Duration of treatment in days */
  duration: number;
}

/**
 * Union type for all treatment configurations.
 */
export type TreatmentConfig = RadiationConfig | ChemotherapyConfig | ImmunotherapyConfig;

/**
 * Preset configuration for a specific cancer type.
 * Contains biologically-derived default parameters.
 */
export interface CancerPreset {
  /** Cancer type identifier */
  type: CancerType;
  /** Display name */
  name: string;
  /** Default growth rate for this cancer type (per day) */
  defaultGrowthRate: number;
  /** Default carrying capacity in mm³ */
  defaultCarryingCapacity: number;
  /** Recommended model type for this cancer */
  recommendedModel: ModelType;
  /** Typical doubling time range in days */
  typicalDoublingTime: { min: number; max: number };
  /** Brief description of the cancer's growth characteristics */
  description: string;
}

/**
 * Derivative function type for the ODE solver.
 * Takes current time and value, returns the rate of change.
 */
export type DerivativeFunction = (t: number, y: number) => number;

/**
 * Vector derivative function type for multi-variable ODE systems.
 * Takes current time and state vector, returns rate of change for each variable.
 */
export type VectorDerivativeFunction = (t: number, y: number[]) => number[];

/**
 * Data point for multi-variable simulations.
 */
export interface MultiVariableDataPoint {
  /** Time in days since simulation start */
  t: number;
  /** State vector (e.g., [sensitiveVolume, resistantVolume]) */
  y: number[];
}

// =============================================================================
// TIER 3: COMBINATION THERAPY TYPES
// =============================================================================

/**
 * Sequencing mode for combination therapy.
 */
export type CombinationSequencing =
  | 'sequential' // Apply one after the other (radiation → chemo)
  | 'concurrent' // Apply simultaneously where schedules overlap
  | 'alternating'; // Alternate between treatments

/**
 * Configuration for combination therapy (chemo + radiation).
 */
export interface CombinationTherapyConfig {
  type: 'combination';
  /** Radiation component of the combination */
  radiation: Omit<RadiationConfig, 'type'>;
  /** Chemotherapy component of the combination */
  chemotherapy: Omit<ChemotherapyConfig, 'type'>;
  /** How to sequence the two treatments */
  sequencing: CombinationSequencing;
  /** Interaction factor: >1 synergistic, <1 antagonistic, =1 independent */
  interactionFactor?: number;
}

// =============================================================================
// TIER 3: DRUG RESISTANCE TYPES
// =============================================================================

/**
 * Configuration for drug resistance emergence model.
 *
 * Models two populations:
 * - Sensitive cells: Killed by treatment at normal rate
 * - Resistant cells: Survive treatment, emerge via mutation
 *
 * Mathematical model:
 * dS/dt = rs*S*(1 - (S+R)/K) - μ*S - killRate*S  (sensitive)
 * dR/dt = rr*R*(1 - (S+R)/K) + μ*S              (resistant)
 *
 * Where:
 * - μ = mutation rate from sensitive to resistant
 * - rs, rr = growth rates of sensitive/resistant cells
 * - K = shared carrying capacity
 */
export interface DrugResistanceConfig {
  type: 'drug-resistance';
  /** Initial fraction of resistant cells (0-1) */
  initialResistantFraction: number;
  /** Mutation rate from sensitive to resistant (per day) */
  mutationRate: number;
  /** Growth rate of sensitive cells (per day) */
  sensitiveGrowthRate: number;
  /** Growth rate of resistant cells (per day), typically lower */
  resistantGrowthRate: number;
  /** Carrying capacity for total population (mm³) */
  carryingCapacity: number;
  /** Treatment configuration (only affects sensitive cells) */
  treatment: ChemotherapyConfig;
}

/**
 * Output from drug resistance simulation.
 */
export interface DrugResistanceOutput {
  /** Time-series data for both populations */
  data: MultiVariableDataPoint[];
  /** Labels for the populations */
  populationLabels: ['sensitive', 'resistant'];
  /** Final volume of sensitive cells */
  finalSensitiveVolume: number;
  /** Final volume of resistant cells */
  finalResistantVolume: number;
  /** Final total tumor volume */
  finalTotalVolume: number;
  /** Fraction of tumor that is resistant at end */
  finalResistantFraction: number;
  /** Time at which resistant cells become dominant (>50%) */
  resistanceDominanceDay: number | null;
}

// =============================================================================
// TIER 3: TUMOR HETEROGENEITY TYPES
// =============================================================================

/**
 * Properties of a cell population within a heterogeneous tumor.
 */
export interface CellPopulationProperties {
  /** Display name for this population */
  name: string;
  /** Intrinsic growth rate (per day) */
  growthRate: number;
  /** Carrying capacity contribution (mm³) */
  carryingCapacity: number;
  /** Initial volume (mm³) */
  initialVolume: number;
  /** Radiation sensitivity (alpha parameter) */
  radiationAlpha: number;
  /** Radiation sensitivity (beta parameter) */
  radiationBeta: number;
  /** Chemotherapy sensitivity (kill fraction) */
  chemoSensitivity: number;
}

/**
 * Configuration for heterogeneous tumor model (2 cell populations).
 *
 * Models two distinct cell populations within the same tumor:
 * - Fast-growing, treatment-sensitive cells
 * - Slow-growing, treatment-resistant cells
 *
 * Mathematical model (competitive Lotka-Volterra):
 * dV1/dt = r1*V1*(1 - (V1 + α12*V2)/K1) - treatment1
 * dV2/dt = r2*V2*(1 - (V2 + α21*V1)/K2) - treatment2
 *
 * Where α12, α21 are competition coefficients
 */
export interface TumorHeterogeneityConfig {
  type: 'tumor-heterogeneity';
  /** First cell population (e.g., fast-growing/sensitive) */
  population1: CellPopulationProperties;
  /** Second cell population (e.g., slow-growing/resistant) */
  population2: CellPopulationProperties;
  /** Competition coefficient: effect of pop2 on pop1 */
  competitionCoeff12: number;
  /** Competition coefficient: effect of pop1 on pop2 */
  competitionCoeff21: number;
  /** Optional treatment to apply */
  treatment?: TreatmentConfig;
  /** Time step for numerical integration (days) */
  timeStep: number;
  /** Total simulation duration (days) */
  totalDays: number;
}

/**
 * Output from tumor heterogeneity simulation.
 */
export interface TumorHeterogeneityOutput {
  /** Time-series data for both populations */
  data: MultiVariableDataPoint[];
  /** Properties of population 1 */
  population1: CellPopulationProperties;
  /** Properties of population 2 */
  population2: CellPopulationProperties;
  /** Final volume of population 1 */
  finalVolume1: number;
  /** Final volume of population 2 */
  finalVolume2: number;
  /** Final total tumor volume */
  finalTotalVolume: number;
  /** Composition at end: fraction of total that is population 1 */
  finalComposition: number;
}

/**
 * Extended union type for all treatment configurations including Tier 3.
 */
export type ExtendedTreatmentConfig =
  | TreatmentConfig
  | CombinationTherapyConfig;
