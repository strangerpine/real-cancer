/**
 * Radiation Therapy Model - Linear-Quadratic (LQ) Model
 *
 * Biology Background:
 * Radiation therapy damages DNA in cancer cells, causing cell death through
 * two mechanisms captured by the Linear-Quadratic model:
 *
 * 1. Linear component (αD): Single-hit lethal damage
 *    - Single radiation track causes irreparable DNA double-strand break
 *    - Probability proportional to dose (α parameter)
 *
 * 2. Quadratic component (βD²): Two-hit lethal damage
 *    - Two separate radiation tracks cause damage that combines to be lethal
 *    - Probability proportional to dose squared (β parameter)
 *
 * Mathematical Model:
 * Survival Fraction: S = exp(-αD - βD²)
 *
 * Where:
 * - S = fraction of cells surviving after dose D
 * - α = linear sensitivity coefficient (Gy⁻¹)
 * - β = quadratic sensitivity coefficient (Gy⁻²)
 * - D = radiation dose in Gray (Gy)
 *
 * Clinical Parameters:
 * - α/β ratio: Characteristic of tissue type
 *   - Tumors: typically 10 Gy (high α, radiation sensitive)
 *   - Late-responding normal tissues: 2-3 Gy
 * - Typical α: 0.1-0.5 Gy⁻¹ for tumors
 * - Typical β: 0.01-0.05 Gy⁻²
 *
 * Fractionation:
 * - Total dose is split into fractions to spare normal tissue
 * - Allows normal tissue repair between fractions
 * - Typical: 2 Gy per fraction, 5 days/week for 6 weeks (60 Gy total)
 */

import type {
  SimulationOutput,
  SimulationDataPoint,
  RadiationConfig,
  PhaseLabel,
} from '@/types/engine-types';
import { calculateDoublingTime } from '../solver';

/**
 * Calculates the survival fraction using the Linear-Quadratic model.
 *
 * @param dose - Radiation dose in Gray (Gy)
 * @param alpha - Linear coefficient (Gy⁻¹)
 * @param beta - Quadratic coefficient (Gy⁻²)
 * @returns Survival fraction (0 to 1)
 */
function calculateSurvivalFraction(
  dose: number,
  alpha: number,
  beta: number
): number {
  // S = exp(-αD - βD²)
  return Math.exp(-alpha * dose - beta * dose * dose);
}

/**
 * Determines the phase label after radiation treatment.
 *
 * @param currentVolume - Current tumor volume
 * @param previousVolume - Previous tumor volume
 * @param originalVolume - Volume before any treatment
 * @returns Appropriate phase label
 */
function determinePhaseAfterTreatment(
  currentVolume: number,
  previousVolume: number,
  originalVolume: number
): PhaseLabel {
  // If volume is decreasing, tumor is regressing
  if (currentVolume < previousVolume * 0.99) {
    return 'Regression';
  }

  // If volume has decreased from original
  if (currentVolume < originalVolume * 0.9) {
    return 'Regression';
  }

  // If volume is stable (within 1%)
  if (Math.abs(currentVolume - previousVolume) / previousVolume < 0.01) {
    return 'Plateau';
  }

  // Still growing despite treatment
  return 'Linear Growth';
}

/**
 * Applies radiation therapy to a tumor growth simulation.
 *
 * The Linear-Quadratic model is applied at each treatment fraction,
 * reducing tumor volume by the calculated survival fraction.
 *
 * @param simulation - The tumor growth simulation output
 * @param config - Radiation treatment configuration
 * @returns Modified simulation with treatment effects applied
 *
 * @example
 * const radiation: RadiationConfig = {
 *   type: 'radiation',
 *   alpha: 0.3,        // Typical for tumors
 *   beta: 0.03,        // α/β = 10 Gy
 *   dosePerFraction: 2, // Standard fractionation
 *   fractions: 30,      // 6 weeks of treatment
 *   startDay: 30,       // Start after 30 days of growth
 *   frequency: 1        // Daily (weekdays typically)
 * };
 * const treatedSimulation = applyRadiation(growthSimulation, radiation);
 */
export function applyRadiation(
  simulation: SimulationOutput,
  config: RadiationConfig
): SimulationOutput {
  const {
    alpha,
    beta,
    dosePerFraction,
    fractions,
    startDay,
    frequency,
  } = config;

  // Validate inputs
  if (alpha < 0 || beta < 0) {
    throw new Error('Alpha and beta parameters must be non-negative');
  }
  if (dosePerFraction <= 0) {
    throw new Error('Dose per fraction must be positive');
  }
  if (fractions <= 0) {
    throw new Error('Number of fractions must be positive');
  }

  // Calculate survival fraction for each dose
  const survivalPerFraction = calculateSurvivalFraction(dosePerFraction, alpha, beta);

  // Create set of treatment days
  const treatmentDays = new Set<number>();
  for (let i = 0; i < fractions; i++) {
    treatmentDays.add(startDay + i * frequency);
  }

  // Apply treatment to simulation data
  // Track cumulative reduction factor from all treatments applied
  const treatedData: SimulationDataPoint[] = [];
  let cumulativeReductionFactor = 1.0;
  const originalVolume = simulation.data[0].y;

  for (const point of simulation.data) {
    // Check if this is a treatment day
    const dayIndex = Math.round(point.t);

    if (treatmentDays.has(dayIndex)) {
      // Apply radiation: multiply cumulative factor by survival fraction
      cumulativeReductionFactor *= survivalPerFraction;
      treatmentDays.delete(dayIndex); // Ensure each fraction only applied once
    }

    // Apply cumulative reduction to current point
    let currentVolume = point.y * cumulativeReductionFactor;

    // Ensure volume doesn't go below a minimal threshold
    currentVolume = Math.max(currentVolume, 0.001);

    treatedData.push({
      t: point.t,
      y: currentVolume,
    });
  }

  // Calculate final metrics
  const finalVolume = treatedData[treatedData.length - 1].y;
  const prevVolume = treatedData.length > 1
    ? treatedData[treatedData.length - 2].y
    : originalVolume;

  // Estimate growth rate from recent data (may be negative after treatment)
  const volumeChange = finalVolume - prevVolume;
  const timeStep = treatedData.length > 1
    ? treatedData[treatedData.length - 1].t - treatedData[treatedData.length - 2].t
    : 1;
  const estimatedGrowthRate = volumeChange / timeStep;

  const doublingTime = calculateDoublingTime(finalVolume, Math.max(0, estimatedGrowthRate));
  const phaseLabel = determinePhaseAfterTreatment(finalVolume, prevVolume, originalVolume);

  return {
    data: treatedData,
    doublingTime,
    phaseLabel,
    modelType: simulation.modelType,
    finalVolume,
  };
}
