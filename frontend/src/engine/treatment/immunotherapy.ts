/**
 * Immunotherapy Model - Immune Boost with Saturation Kinetics
 *
 * Biology Background:
 * Immunotherapy enhances the body's immune system to recognize and destroy
 * cancer cells. Unlike chemotherapy and radiation that directly kill cells,
 * immunotherapy works through immune-mediated mechanisms:
 *
 * 1. Checkpoint Inhibitors: Remove brakes on T-cell activity
 * 2. CAR-T Therapy: Engineer T-cells to recognize tumor antigens
 * 3. Cancer Vaccines: Train immune system to recognize tumor cells
 * 4. Cytokines: Stimulate immune cell proliferation and activity
 *
 * Mathematical Model:
 * The immune kill term follows Michaelis-Menten (saturation) kinetics:
 *
 * Kill rate = (immuneKillRate × V) / (V + halfMaxConstant)
 *
 * Where:
 * - V = tumor volume (mm³)
 * - immuneKillRate = maximum immune-mediated kill rate (mm³/day)
 * - halfMaxConstant = tumor volume at which kill rate is half-maximal (mm³)
 *
 * Key Properties:
 * - At small V: kill rate ≈ immuneKillRate × V / halfMaxConstant (linear)
 * - At large V: kill rate ≈ immuneKillRate (saturates, constant)
 * - At V = halfMaxConstant: kill rate = immuneKillRate / 2
 *
 * Clinical Considerations:
 * - Delayed Response: Immune activation takes time (weeks to months)
 * - Pseudoprogression: Tumor may appear larger initially due to immune infiltrate
 * - Durable Responses: Once effective, responses can be long-lasting
 * - Tumor Microenvironment: Affects immune cell infiltration and function
 */

import type {
  SimulationOutput,
  SimulationDataPoint,
  ImmunotherapyConfig,
  PhaseLabel,
} from '@/types/engine-types';
import { calculateDoublingTime } from '../solver';

/**
 * Calculates the immune-mediated kill for a given tumor volume.
 *
 * Uses Michaelis-Menten kinetics where the kill rate saturates at high volumes.
 *
 * @param volume - Current tumor volume (mm³)
 * @param immuneKillRate - Maximum kill rate (mm³/day)
 * @param halfMaxConstant - Volume at half-maximal kill rate (mm³)
 * @returns Volume killed per day (mm³/day)
 */
function calculateImmuneKill(
  volume: number,
  immuneKillRate: number,
  halfMaxConstant: number
): number {
  if (volume <= 0) {
    return 0;
  }
  // Michaelis-Menten: rate = Vmax * S / (Km + S)
  return (immuneKillRate * volume) / (volume + halfMaxConstant);
}

/**
 * Determines the phase label after immunotherapy treatment.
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
  // Significant decrease indicates regression
  if (currentVolume < previousVolume * 0.95) {
    return 'Regression';
  }

  // Tumor smaller than original
  if (currentVolume < originalVolume * 0.7) {
    return 'Regression';
  }

  // Stable disease
  if (Math.abs(currentVolume - previousVolume) / previousVolume < 0.02) {
    return 'Plateau';
  }

  // Slow growth (immune control)
  if (currentVolume < previousVolume * 1.05) {
    return 'Linear Growth';
  }

  // Growing despite treatment
  return 'Exponential Growth';
}

/**
 * Applies immunotherapy treatment to a tumor growth simulation.
 *
 * Unlike radiation and chemotherapy that apply discrete doses, immunotherapy
 * provides continuous immune system enhancement over the treatment duration.
 * The immune kill is applied continuously during the treatment window.
 *
 * @param simulation - The tumor growth simulation output
 * @param config - Immunotherapy treatment configuration
 * @param _growthRate - The tumor's intrinsic growth rate (unused, kept for API compatibility)
 * @returns Modified simulation with treatment effects applied
 *
 * @example
 * const immunotherapy: ImmunotherapyConfig = {
 *   type: 'immunotherapy',
 *   immuneKillRate: 50,     // mm³/day maximum kill rate
 *   halfMaxConstant: 500,   // Half-max at 500 mm³
 *   startDay: 30,           // Start after 30 days
 *   duration: 180           // 6 months of treatment
 * };
 * const treatedSimulation = applyImmunotherapy(growthSimulation, immunotherapy);
 */
export function applyImmunotherapy(
  simulation: SimulationOutput,
  config: ImmunotherapyConfig,
  _growthRate: number = 0.05
): SimulationOutput {
  const {
    immuneKillRate,
    halfMaxConstant,
    startDay,
    duration,
  } = config;

  // Validate inputs
  if (immuneKillRate < 0) {
    throw new Error('Immune kill rate must be non-negative');
  }
  if (halfMaxConstant <= 0) {
    throw new Error('Half-max constant must be positive');
  }
  if (duration < 0) {
    throw new Error('Duration must be non-negative');
  }

  const originalData = simulation.data;
  const originalVolume = originalData[0].y;
  const endDay = startDay + duration;

  // Find the time step from original simulation
  const timeStep = originalData.length > 1
    ? originalData[1].t - originalData[0].t
    : 0.1;

  // Build new trajectory with immunotherapy effects
  const treatedData: SimulationDataPoint[] = [];
  let currentVolume = originalVolume;

  for (let i = 0; i < originalData.length; i++) {
    const point = originalData[i];
    const t = point.t;

    if (t < startDay) {
      // Before treatment: use original trajectory
      currentVolume = point.y;
    } else if (t <= endDay) {
      // During treatment: apply immune kill continuously
      // Calculate what the untreated growth would add
      const prevUntreated = i > 0 ? originalData[i - 1].y : originalVolume;
      const growth = point.y - prevUntreated;

      // Apply growth to current treated volume
      currentVolume += growth;

      // Apply immune kill for this time step
      const killRate = calculateImmuneKill(currentVolume, immuneKillRate, halfMaxConstant);
      const killed = killRate * timeStep;
      currentVolume -= killed;
    } else {
      // After treatment: reduced immune effect (memory)
      const prevUntreated = i > 0 ? originalData[i - 1].y : originalVolume;
      const growth = point.y - prevUntreated;

      currentVolume += growth;

      // Residual immune activity (30% of treatment effect)
      const residualKillRate = calculateImmuneKill(
        currentVolume,
        immuneKillRate * 0.3,
        halfMaxConstant
      );
      const killed = residualKillRate * timeStep;
      currentVolume -= killed;
    }

    // Ensure volume stays positive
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

  // Estimate growth rate
  const volumeChange = finalVolume - prevVolume;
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
