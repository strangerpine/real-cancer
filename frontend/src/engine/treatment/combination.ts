/**
 * Combination Therapy Model - Chemoradiation
 *
 * Biology Background:
 * Combination therapy (chemoradiation) is a treatment approach that uses
 * chemotherapy and radiation therapy together. This can be more effective
 * than either treatment alone due to:
 *
 * 1. Radiosensitization: Some chemotherapy drugs make cancer cells more
 *    sensitive to radiation damage
 * 2. Spatial Cooperation: Chemo targets distant micrometastases while
 *    radiation controls local disease
 * 3. Temporal Cooperation: Different mechanisms of cell kill complement
 *    each other
 *
 * Mathematical Model:
 * The combined effect depends on sequencing:
 *
 * Sequential: Apply radiation first, then chemotherapy (or vice versa)
 *   V_final = V × S_radiation × S_chemotherapy
 *
 * Concurrent: Both applied in overlapping time windows
 *   V_final = V × (S_radiation × S_chemotherapy × interactionFactor)
 *   where interactionFactor > 1 indicates synergy
 *
 * Alternating: Alternate between treatments to minimize toxicity
 *   Similar to sequential but with interleaved scheduling
 *
 * Clinical Considerations:
 * - Toxicity: Combined treatments increase side effects
 * - Timing: Optimal sequencing varies by cancer type
 * - Synergy: Some drug-radiation combinations are synergistic
 * - Recovery: Normal tissue needs time to recover between cycles
 */

import type {
  SimulationOutput,
  SimulationDataPoint,
  CombinationTherapyConfig,
  RadiationConfig,
  ChemotherapyConfig,
  PhaseLabel,
} from '@/types/engine-types';
import { calculateDoublingTime } from '../solver';

/**
 * Calculates survival fraction for radiation using Linear-Quadratic model.
 */
function calculateRadiationSurvival(
  dose: number,
  alpha: number,
  beta: number
): number {
  return Math.exp(-alpha * dose - beta * dose * dose);
}

/**
 * Calculates survival fraction for chemotherapy using log-kill model.
 */
function calculateChemoSurvival(dosage: number, killFraction: number): number {
  return Math.max(0, 1 - dosage * killFraction);
}

/**
 * Generates treatment schedule for radiation.
 */
function generateRadiationSchedule(
  config: Omit<RadiationConfig, 'type'>,
): Map<number, number> {
  const schedule = new Map<number, number>();
  for (let i = 0; i < config.fractions; i++) {
    const day = config.startDay + i * config.frequency;
    schedule.set(day, config.dosePerFraction);
  }
  return schedule;
}

/**
 * Generates treatment schedule for chemotherapy.
 */
function generateChemoSchedule(
  config: Omit<ChemotherapyConfig, 'type'>,
): Set<number> {
  const schedule = new Set<number>();
  for (let i = 0; i < config.cycles; i++) {
    schedule.add(config.startDay + i * config.frequency);
  }
  return schedule;
}

/**
 * Determines the phase label after combination treatment.
 */
function determinePhaseAfterTreatment(
  currentVolume: number,
  previousVolume: number,
  originalVolume: number
): PhaseLabel {
  // Significant decrease indicates regression
  if (currentVolume < previousVolume * 0.95) {
    return 'Regression';
  }

  // Tumor much smaller than original
  if (currentVolume < originalVolume * 0.5) {
    return 'Regression';
  }

  // Stable disease
  if (Math.abs(currentVolume - previousVolume) / previousVolume < 0.02) {
    return 'Plateau';
  }

  // Growing despite treatment
  return 'Linear Growth';
}

/**
 * Applies combination therapy (chemo + radiation) to a tumor growth simulation.
 *
 * Supports three sequencing modes:
 * - Sequential: Apply all radiation, then all chemotherapy (or vice versa)
 * - Concurrent: Both treatments applied in overlapping time windows
 * - Alternating: Treatments alternate week by week
 *
 * @param simulation - The tumor growth simulation output
 * @param config - Combination therapy configuration
 * @returns Modified simulation with combined treatment effects
 *
 * @example
 * const combo: CombinationTherapyConfig = {
 *   type: 'combination',
 *   radiation: {
 *     alpha: 0.3, beta: 0.03,
 *     dosePerFraction: 2, fractions: 30,
 *     startDay: 30, frequency: 1
 *   },
 *   chemotherapy: {
 *     killFraction: 0.9, dosage: 1.0,
 *     cycles: 6, startDay: 30, frequency: 21
 *   },
 *   sequencing: 'concurrent',
 *   interactionFactor: 1.2  // 20% synergy
 * };
 * const result = applyCombinationTherapy(simulation, combo);
 */
export function applyCombinationTherapy(
  simulation: SimulationOutput,
  config: CombinationTherapyConfig
): SimulationOutput {
  const {
    radiation,
    chemotherapy,
    sequencing,
    interactionFactor = 1.0,
  } = config;

  // Validate inputs
  if (radiation.alpha < 0 || radiation.beta < 0) {
    throw new Error('Radiation alpha and beta must be non-negative');
  }
  if (chemotherapy.killFraction < 0 || chemotherapy.killFraction > 1) {
    throw new Error('Chemotherapy kill fraction must be between 0 and 1');
  }
  if (interactionFactor < 0) {
    throw new Error('Interaction factor must be non-negative');
  }

  // Generate treatment schedules
  const radiationSchedule = generateRadiationSchedule(radiation);
  const chemoSchedule = generateChemoSchedule(chemotherapy);

  // Calculate base survival fractions
  const radiationSurvivalPerFraction = calculateRadiationSurvival(
    radiation.dosePerFraction,
    radiation.alpha,
    radiation.beta
  );
  const chemoSurvivalPerCycle = calculateChemoSurvival(
    chemotherapy.dosage,
    chemotherapy.killFraction
  );

  // Apply treatment to simulation data
  const treatedData: SimulationDataPoint[] = [];
  let cumulativeReductionFactor = 1.0;
  const originalVolume = simulation.data[0].y;

  // Track which treatments have been applied (prevent double-counting)
  const appliedRadiation = new Set<number>();
  const appliedChemo = new Set<number>();

  for (const point of simulation.data) {
    const dayIndex = Math.round(point.t);

    // Check for radiation on this day
    const hasRadiation =
      radiationSchedule.has(dayIndex) && !appliedRadiation.has(dayIndex);
    // Check for chemotherapy on this day
    const hasChemo =
      chemoSchedule.has(dayIndex) && !appliedChemo.has(dayIndex);

    if (hasRadiation && hasChemo) {
      // Both treatments on same day - apply interaction factor
      if (sequencing === 'concurrent') {
        // Synergistic/antagonistic interaction
        const combinedSurvival =
          radiationSurvivalPerFraction *
          chemoSurvivalPerCycle *
          (1 / interactionFactor); // Lower survival = more kill for synergy
        cumulativeReductionFactor *= combinedSurvival;
      } else {
        // For sequential/alternating, apply independently
        cumulativeReductionFactor *= radiationSurvivalPerFraction;
        cumulativeReductionFactor *= chemoSurvivalPerCycle;
      }
      appliedRadiation.add(dayIndex);
      appliedChemo.add(dayIndex);
    } else if (hasRadiation) {
      cumulativeReductionFactor *= radiationSurvivalPerFraction;
      appliedRadiation.add(dayIndex);
    } else if (hasChemo) {
      cumulativeReductionFactor *= chemoSurvivalPerCycle;
      appliedChemo.add(dayIndex);
    }

    // Apply cumulative reduction
    let currentVolume = point.y * cumulativeReductionFactor;
    currentVolume = Math.max(currentVolume, 0.001);

    treatedData.push({
      t: point.t,
      y: currentVolume,
    });
  }

  // Calculate final metrics
  const finalVolume = treatedData[treatedData.length - 1].y;
  const prevVolume =
    treatedData.length > 1
      ? treatedData[treatedData.length - 2].y
      : originalVolume;

  const volumeChange = finalVolume - prevVolume;
  const timeStep =
    treatedData.length > 1
      ? treatedData[treatedData.length - 1].t -
        treatedData[treatedData.length - 2].t
      : 1;
  const estimatedGrowthRate = volumeChange / timeStep;

  const doublingTime = calculateDoublingTime(
    finalVolume,
    Math.max(0, estimatedGrowthRate)
  );
  const phaseLabel = determinePhaseAfterTreatment(
    finalVolume,
    prevVolume,
    originalVolume
  );

  return {
    data: treatedData,
    doublingTime,
    phaseLabel,
    modelType: simulation.modelType,
    finalVolume,
  };
}

/**
 * Creates a standard chemoradiation protocol for common cancer types.
 *
 * @param cancerType - Type of cancer (affects default parameters)
 * @param startDay - Day to begin treatment
 * @returns Pre-configured combination therapy settings
 */
export function createChemoradiationProtocol(
  cancerType: 'head-neck' | 'lung' | 'cervical' | 'esophageal',
  startDay: number = 30
): CombinationTherapyConfig {
  // Standard protocols based on cancer type
  const protocols: Record<
    typeof cancerType,
    CombinationTherapyConfig
  > = {
    'head-neck': {
      type: 'combination',
      radiation: {
        alpha: 0.35,
        beta: 0.035,
        dosePerFraction: 2,
        fractions: 35, // 70 Gy total
        startDay,
        frequency: 1, // Daily (weekdays)
      },
      chemotherapy: {
        killFraction: 0.7,
        dosage: 1.0,
        cycles: 3,
        startDay: startDay + 7, // Start week 2
        frequency: 21,
      },
      sequencing: 'concurrent',
      interactionFactor: 1.3, // Cisplatin radiosensitization
    },
    lung: {
      type: 'combination',
      radiation: {
        alpha: 0.30,
        beta: 0.030,
        dosePerFraction: 2,
        fractions: 30, // 60 Gy total
        startDay,
        frequency: 1,
      },
      chemotherapy: {
        killFraction: 0.6,
        dosage: 1.0,
        cycles: 4,
        startDay,
        frequency: 21,
      },
      sequencing: 'concurrent',
      interactionFactor: 1.2,
    },
    cervical: {
      type: 'combination',
      radiation: {
        alpha: 0.40,
        beta: 0.040,
        dosePerFraction: 1.8,
        fractions: 28, // 50.4 Gy external beam
        startDay,
        frequency: 1,
      },
      chemotherapy: {
        killFraction: 0.5,
        dosage: 1.0,
        cycles: 5,
        startDay,
        frequency: 7, // Weekly cisplatin
      },
      sequencing: 'concurrent',
      interactionFactor: 1.4, // High synergy for cervical
    },
    esophageal: {
      type: 'combination',
      radiation: {
        alpha: 0.32,
        beta: 0.032,
        dosePerFraction: 1.8,
        fractions: 28,
        startDay,
        frequency: 1,
      },
      chemotherapy: {
        killFraction: 0.65,
        dosage: 1.0,
        cycles: 4,
        startDay,
        frequency: 14, // Biweekly
      },
      sequencing: 'concurrent',
      interactionFactor: 1.25,
    },
  };

  return protocols[cancerType];
}
