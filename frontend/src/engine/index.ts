/**
 * Tumor Growth Simulation Engine
 *
 * This module provides a complete simulation engine for modeling tumor growth
 * and treatment response. It integrates mathematical models of tumor dynamics
 * with treatment modalities to predict disease progression.
 *
 * Core Components:
 * - RK4 ODE Solver: Numerical integration for differential equations
 * - Growth Models: Exponential, Logistic, and Gompertz tumor growth
 * - Treatment Models: Radiation, Chemotherapy, and Immunotherapy
 * - Cancer Presets: Biologically-derived default parameters
 *
 * Usage:
 * @example
 * import { runSimulation, getPreset, presetToConfig } from './engine';
 *
 * // Simple simulation
 * const config = presetToConfig('breast', { totalDays: 180 });
 * const result = runSimulation(config);
 *
 * // Simulation with treatment
 * const treatment = {
 *   type: 'radiation',
 *   alpha: 0.3,
 *   beta: 0.03,
 *   dosePerFraction: 2,
 *   fractions: 30,
 *   startDay: 30,
 *   frequency: 1
 * };
 * const treatedResult = runSimulation(config, treatment);
 */

// Re-export types
export type {
  SimulationConfig,
  SimulationOutput,
  SimulationDataPoint,
  ModelType,
  PhaseLabel,
  CancerType,
  TreatmentType,
  TreatmentConfig,
  RadiationConfig,
  ChemotherapyConfig,
  ImmunotherapyConfig,
  CancerPreset,
  DerivativeFunction,
  // Tier 3: Multi-variable types
  VectorDerivativeFunction,
  MultiVariableDataPoint,
  // Tier 3: Combination therapy
  CombinationTherapyConfig,
  CombinationSequencing,
  // Tier 3: Drug resistance
  DrugResistanceConfig,
  DrugResistanceOutput,
  // Tier 3: Tumor heterogeneity
  TumorHeterogeneityConfig,
  TumorHeterogeneityOutput,
  CellPopulationProperties,
  ExtendedTreatmentConfig,
} from '@/types/engine-types';

// Export solver utilities
export {
  solve,
  rk4Step,
  calculateDoublingTime,
  estimateGrowthRate,
  // Tier 3: Multi-variable solver
  solveVector,
  rk4StepVector,
} from './solver';

// Export growth models
export { exponentialGrowth } from './models/exponential';
export { logisticGrowth } from './models/logistic';
export { gompertzGrowth } from './models/gompertz';

// Export treatment models
export { applyRadiation } from './treatment/radiation';
export { applyChemotherapy } from './treatment/chemotherapy';
export { applyImmunotherapy } from './treatment/immunotherapy';
// Tier 3: Combination therapy
export {
  applyCombinationTherapy,
  createChemoradiationProtocol,
} from './treatment/combination';

// Tier 3: Drug resistance model
export {
  simulateDrugResistance,
  estimateTimeToResistance,
  createResistanceScenario,
} from './models/drugResistance';

// Tier 3: Tumor heterogeneity model
export {
  simulateTumorHeterogeneity,
  createHeterogeneityScenario,
  calculateHeterogeneityMetrics,
} from './models/tumorHeterogeneity';

// Export presets
export {
  getPreset,
  presetToConfig,
  getAllCancerTypes,
  getAllPresets,
  doublingTimeToGrowthRate,
  growthRateToDoublingTime,
} from './presets';

// Import for internal use
import type {
  SimulationConfig,
  SimulationOutput,
  ExtendedTreatmentConfig,
} from '@/types/engine-types';
import { exponentialGrowth } from './models/exponential';
import { logisticGrowth } from './models/logistic';
import { gompertzGrowth } from './models/gompertz';
import { applyRadiation } from './treatment/radiation';
import { applyChemotherapy } from './treatment/chemotherapy';
import { applyImmunotherapy } from './treatment/immunotherapy';
import { applyCombinationTherapy } from './treatment/combination';

/**
 * Runs a complete tumor growth simulation with optional treatment (backend API).
 *
 * This is the internal engine function using backend types.
 * For frontend use with UI types, use the exported runSimulation function.
 *
 * @param config - Backend simulation configuration
 * @param treatment - Optional backend treatment configuration
 * @returns Backend simulation output with data array
 */
function runSimulationCore(
  config: SimulationConfig,
  treatment?: ExtendedTreatmentConfig
): SimulationOutput {
  // Step 1: Run the appropriate growth model
  let simulation: SimulationOutput;

  switch (config.modelType) {
    case 'exponential':
      simulation = exponentialGrowth(config);
      break;
    case 'logistic':
      simulation = logisticGrowth(config);
      break;
    case 'gompertz':
      simulation = gompertzGrowth(config);
      break;
    default:
      // TypeScript exhaustiveness check
      const exhaustiveCheck: never = config.modelType;
      throw new Error(`Unknown model type: ${exhaustiveCheck}`);
  }

  // Step 2: Apply treatment if provided
  if (!treatment) {
    return simulation;
  }

  switch (treatment.type) {
    case 'radiation':
      return applyRadiation(simulation, treatment);
    case 'chemotherapy':
      return applyChemotherapy(simulation, treatment);
    case 'immunotherapy':
      return applyImmunotherapy(simulation, treatment, config.growthRate);
    case 'combination':
      return applyCombinationTherapy(simulation, treatment);
    default:
      // TypeScript exhaustiveness check
      const exhaustiveCheck: never = treatment;
      throw new Error(`Unknown treatment type: ${exhaustiveCheck}`);
  }
}

/**
 * Runs multiple simulations with different treatment scenarios (backend API).
 *
 * @param config - Base backend simulation configuration
 * @param treatments - Array of backend treatment configurations to compare
 * @returns Array of backend simulation outputs
 */
export function runComparison(
  config: SimulationConfig,
  treatments: ExtendedTreatmentConfig[]
): SimulationOutput[] {
  const results: SimulationOutput[] = [];
  results.push(runSimulationCore(config));
  for (const treatment of treatments) {
    results.push(runSimulationCore(config, treatment));
  }
  return results;
}

// Also export runSimulationCore for internal use
export { runSimulationCore as runSimulationBackend };

// =============================================================================
// FRONTEND ADAPTER
// =============================================================================
// The following provides the frontend-compatible API using UI types

import type {
  SimulationConfig as FrontendSimulationConfig,
  TreatmentConfig as FrontendTreatmentConfig,
  SimulationOutput as FrontendSimulationOutput,
} from '@/types';

/** Cells per mm³ of tumor tissue (standard approximation) */
const CELLS_PER_MM3 = 1_000_000;

/**
 * Run a tumor growth simulation with frontend types.
 *
 * This is the main entry point for frontend components. It:
 * 1. Converts frontend config (with timeStepDays) to backend format (with timeStep)
 * 2. Converts frontend treatment config to detailed backend treatment config
 * 3. Runs the backend simulation engine
 * 4. Converts output from data[] to parallel arrays (timePoints[], volumes[], cellCounts[])
 *
 * @param config - Frontend simulation configuration
 * @param treatment - Frontend treatment configuration
 * @returns Frontend simulation output with time series arrays
 */
export function runSimulation(
  config: FrontendSimulationConfig,
  treatment: FrontendTreatmentConfig
): FrontendSimulationOutput {
  // Convert frontend config to backend config
  const backendConfig: SimulationConfig = {
    modelType: config.modelType,
    initialVolume: config.initialVolume,
    growthRate: config.growthRate,
    carryingCapacity: config.carryingCapacity,
    timeStep: config.timeStepDays,
    totalDays: config.totalDays,
  };

  // Convert frontend treatment to backend treatment
  let backendTreatment: ExtendedTreatmentConfig | undefined;

  if (treatment.type !== 'none') {
    const { startDay, dosage, frequency } = treatment;

    switch (treatment.type) {
      case 'radiation':
        backendTreatment = {
          type: 'radiation',
          alpha: treatment.alphaParam ?? 0.3,
          beta: treatment.betaParam ?? 0.03,
          dosePerFraction: dosage * 4,
          fractions: Math.ceil(30 / frequency),
          startDay,
          frequency,
        };
        break;

      case 'chemotherapy':
        backendTreatment = {
          type: 'chemotherapy',
          killFraction: dosage * 0.3,
          dosage,
          cycles: Math.ceil(180 / frequency),
          startDay,
          frequency,
        };
        break;

      case 'immunotherapy':
        backendTreatment = {
          type: 'immunotherapy',
          immuneKillRate: dosage * 0.02,
          halfMaxConstant: 100,
          startDay,
          duration: 90,
        };
        break;
    }
  }

  // Run backend simulation
  const backendOutput = runSimulationCore(backendConfig, backendTreatment);

  // Convert backend output to frontend output
  const timePoints = backendOutput.data.map((point) => point.t);
  const volumes = backendOutput.data.map((point) => point.y);
  const cellCounts = volumes.map((v) => Math.round(v * CELLS_PER_MM3));

  return {
    timePoints,
    volumes,
    cellCounts,
    doublingTime: backendOutput.doublingTime,
    phaseLabel: backendOutput.phaseLabel,
  };
}
