/**
 * Cancer Presets - Biologically-Derived Default Parameters
 *
 * This module provides preset configurations for different cancer types,
 * based on published clinical and biological data. These presets serve as
 * reasonable starting points for simulation but should be adjusted based
 * on individual patient characteristics.
 *
 * Data Sources:
 * - Tumor doubling times: Various clinical studies
 * - Growth rates: Derived from doubling times using r = ln(2) / T_d
 * - Carrying capacities: Based on typical maximum tumor sizes
 *
 * Note: These are population averages. Individual tumors vary significantly.
 */

import type { CancerPreset, CancerType, SimulationConfig } from '@/types/engine-types';

/**
 * Preset configurations for each cancer type.
 * Parameters are based on published clinical data.
 */
const CANCER_PRESETS: Record<CancerType, CancerPreset> = {
  breast: {
    type: 'breast',
    name: 'Breast Cancer',
    defaultGrowthRate: 0.012, // ~58 day doubling time
    defaultCarryingCapacity: 50000, // 50 cm³ max
    recommendedModel: 'gompertz',
    typicalDoublingTime: { min: 30, max: 200 },
    description: 'Highly variable growth rates. Hormone receptor status affects growth dynamics.',
  },

  lung: {
    type: 'lung',
    name: 'Lung Cancer',
    defaultGrowthRate: 0.015, // ~46 day doubling time
    defaultCarryingCapacity: 100000, // 100 cm³ max
    recommendedModel: 'gompertz',
    typicalDoublingTime: { min: 20, max: 150 },
    description: 'NSCLC typically slower than SCLC. Adenocarcinoma vs squamous affects growth.',
  },

  colon: {
    type: 'colon',
    name: 'Colorectal Cancer',
    defaultGrowthRate: 0.008, // ~87 day doubling time
    defaultCarryingCapacity: 80000, // 80 cm³ max
    recommendedModel: 'gompertz',
    typicalDoublingTime: { min: 50, max: 200 },
    description: 'Generally slower growing. MSI-H tumors may behave differently.',
  },

  prostate: {
    type: 'prostate',
    name: 'Prostate Cancer',
    defaultGrowthRate: 0.005, // ~139 day doubling time
    defaultCarryingCapacity: 30000, // 30 cm³ max (confined to prostate)
    recommendedModel: 'logistic',
    typicalDoublingTime: { min: 100, max: 500 },
    description: 'Typically slow-growing. Gleason score correlates with growth rate.',
  },

  pancreatic: {
    type: 'pancreatic',
    name: 'Pancreatic Cancer',
    defaultGrowthRate: 0.025, // ~28 day doubling time
    defaultCarryingCapacity: 50000, // 50 cm³ max
    recommendedModel: 'exponential',
    typicalDoublingTime: { min: 14, max: 60 },
    description: 'Aggressive growth. Often diagnosed late with rapid progression.',
  },

  melanoma: {
    type: 'melanoma',
    name: 'Melanoma',
    defaultGrowthRate: 0.02, // ~35 day doubling time
    defaultCarryingCapacity: 20000, // 20 cm³ for primary
    recommendedModel: 'exponential',
    typicalDoublingTime: { min: 15, max: 100 },
    description: 'Highly variable. Responds well to immunotherapy.',
  },

  glioblastoma: {
    type: 'glioblastoma',
    name: 'Glioblastoma Multiforme',
    defaultGrowthRate: 0.035, // ~20 day doubling time
    defaultCarryingCapacity: 150000, // Limited by cranial cavity
    recommendedModel: 'gompertz',
    typicalDoublingTime: { min: 10, max: 50 },
    description: 'Most aggressive primary brain tumor. Infiltrative growth pattern.',
  },

  leukemia: {
    type: 'leukemia',
    name: 'Leukemia',
    defaultGrowthRate: 0.05, // ~14 day doubling time (acute)
    defaultCarryingCapacity: 1000000, // Measured in cell count
    recommendedModel: 'exponential',
    typicalDoublingTime: { min: 1, max: 100 },
    description: 'Liquid tumor. Acute vs chronic has very different kinetics.',
  },
};

/**
 * Retrieves the preset configuration for a specific cancer type.
 *
 * @param type - The cancer type identifier
 * @returns The cancer preset with default parameters
 *
 * @example
 * const breastPreset = getPreset('breast');
 * console.log(breastPreset.defaultGrowthRate); // 0.012
 */
export function getPreset(type: CancerType): CancerPreset {
  const preset = CANCER_PRESETS[type];
  if (!preset) {
    throw new Error(`Unknown cancer type: ${type}`);
  }
  return preset;
}

/**
 * Converts a cancer preset to a full simulation configuration.
 *
 * @param type - The cancer type identifier
 * @param options - Optional overrides for default values
 * @returns A complete SimulationConfig ready for use
 *
 * @example
 * const config = presetToConfig('breast', { totalDays: 365 });
 */
export function presetToConfig(
  type: CancerType,
  options: Partial<Omit<SimulationConfig, 'modelType'>> = {}
): SimulationConfig {
  const preset = getPreset(type);

  return {
    modelType: preset.recommendedModel,
    initialVolume: options.initialVolume ?? 1, // 1 mm³ default
    growthRate: options.growthRate ?? preset.defaultGrowthRate,
    carryingCapacity: options.carryingCapacity ?? preset.defaultCarryingCapacity,
    timeStep: options.timeStep ?? 0.1, // 0.1 day = 2.4 hours
    totalDays: options.totalDays ?? 365, // 1 year default
  };
}

/**
 * Returns all available cancer types.
 *
 * @returns Array of all cancer type identifiers
 */
export function getAllCancerTypes(): CancerType[] {
  return Object.keys(CANCER_PRESETS) as CancerType[];
}

/**
 * Returns all cancer presets as an array.
 *
 * @returns Array of all cancer presets
 */
export function getAllPresets(): CancerPreset[] {
  return Object.values(CANCER_PRESETS);
}

/**
 * Calculates the growth rate from a doubling time.
 *
 * @param doublingTime - Tumor doubling time in days
 * @returns Growth rate per day
 *
 * @example
 * const rate = doublingTimeToGrowthRate(30); // ~0.0231
 */
export function doublingTimeToGrowthRate(doublingTime: number): number {
  if (doublingTime <= 0) {
    throw new Error('Doubling time must be positive');
  }
  return Math.LN2 / doublingTime;
}

/**
 * Calculates the doubling time from a growth rate.
 *
 * @param growthRate - Growth rate per day
 * @returns Tumor doubling time in days
 *
 * @example
 * const dt = growthRateToDoublingTime(0.0231); // ~30 days
 */
export function growthRateToDoublingTime(growthRate: number): number {
  if (growthRate <= 0) {
    return Infinity;
  }
  return Math.LN2 / growthRate;
}
