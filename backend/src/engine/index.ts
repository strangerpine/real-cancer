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
} from '../types';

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
  TreatmentConfig,
  ExtendedTreatmentConfig,
} from '../types';
import { exponentialGrowth } from './models/exponential';
import { logisticGrowth } from './models/logistic';
import { gompertzGrowth } from './models/gompertz';
import { applyRadiation } from './treatment/radiation';
import { applyChemotherapy } from './treatment/chemotherapy';
import { applyImmunotherapy } from './treatment/immunotherapy';
import { applyCombinationTherapy } from './treatment/combination';

/**
 * Runs a complete tumor growth simulation with optional treatment.
 *
 * This is the main entry point for the simulation engine. It:
 * 1. Selects the appropriate growth model based on configuration
 * 2. Runs the growth simulation using RK4 integration
 * 3. Applies treatment effects if a treatment config is provided
 * 4. Returns the complete simulation output
 *
 * @param config - Simulation configuration specifying model type and parameters
 * @param treatment - Optional treatment configuration to apply
 * @returns Complete simulation output with trajectory data and metrics
 *
 * @example
 * // Basic growth simulation
 * const config: SimulationConfig = {
 *   modelType: 'gompertz',
 *   initialVolume: 1,
 *   growthRate: 0.02,
 *   carryingCapacity: 1000,
 *   timeStep: 0.1,
 *   totalDays: 200
 * };
 * const result = runSimulation(config);
 * console.log(`Final volume: ${result.finalVolume} mm³`);
 * console.log(`Doubling time: ${result.doublingTime} days`);
 *
 * @example
 * // Simulation with radiation treatment
 * const radiation: RadiationConfig = {
 *   type: 'radiation',
 *   alpha: 0.3,
 *   beta: 0.03,
 *   dosePerFraction: 2,
 *   fractions: 30,
 *   startDay: 30,
 *   frequency: 1
 * };
 * const treatedResult = runSimulation(config, radiation);
 */
export function runSimulation(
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
 * Runs multiple simulations with different treatment scenarios.
 *
 * Useful for comparing treatment options or exploring parameter sensitivity.
 *
 * @param config - Base simulation configuration
 * @param treatments - Array of treatment configurations to compare
 * @returns Array of simulation outputs, one per treatment (plus untreated)
 *
 * @example
 * const results = runComparison(config, [radiation, chemo, immuno]);
 * // results[0] = untreated
 * // results[1] = radiation
 * // results[2] = chemotherapy
 * // results[3] = immunotherapy
 */
export function runComparison(
  config: SimulationConfig,
  treatments: ExtendedTreatmentConfig[]
): SimulationOutput[] {
  const results: SimulationOutput[] = [];

  // First, run untreated simulation
  results.push(runSimulation(config));

  // Then run each treatment scenario
  for (const treatment of treatments) {
    results.push(runSimulation(config, treatment));
  }

  return results;
}
