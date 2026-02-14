/**
 * Chemotherapy Model - Log-Kill Hypothesis
 *
 * Biology Background:
 * The log-kill hypothesis, proposed by Skipper et al., states that a given
 * dose of chemotherapy kills a constant fraction of tumor cells, regardless
 * of the total number present. This leads to logarithmic (exponential) decay.
 *
 * Key Principles:
 * 1. Fractional Kill: Each treatment cycle kills a fixed percentage
 * 2. First-Order Kinetics: Kill rate proportional to population
 * 3. Multiple Cycles: Required because not all cells are killed per dose
 *
 * Mathematical Model:
 * N_after = N_before - (dosage × N_before × killFraction)
 * N_after = N_before × (1 - dosage × killFraction)
 *
 * Where:
 * - N = number of tumor cells (or volume as proxy)
 * - dosage = drug dose (normalized units)
 * - killFraction = maximum fraction killable per dose
 *
 * Clinical Considerations:
 * - Cell Cycle Specificity: Many drugs only kill dividing cells
 * - Drug Resistance: Tumor cells can develop resistance over time
 * - Toxicity: Dose limited by effects on normal cells
 * - Growth Fraction: Only proliferating cells are susceptible
 *
 * Typical Parameters:
 * - Kill fraction per cycle: 0.5-0.99 (50-99% of susceptible cells)
 * - Cycle frequency: 21-28 days (allows bone marrow recovery)
 * - Number of cycles: 4-8 typically
 */

import type {
  SimulationOutput,
  SimulationDataPoint,
  ChemotherapyConfig,
  PhaseLabel,
} from '@/types/engine-types';
import { calculateDoublingTime } from '../solver';

/**
 * Calculates cells killed by chemotherapy using log-kill model.
 *
 * @param currentCells - Current number of cells (or volume)
 * @param dosage - Drug dosage (normalized 0-1)
 * @param killFraction - Maximum kill fraction (0-1)
 * @returns Number of cells killed
 */
function calculateCellsKilled(
  currentCells: number,
  dosage: number,
  killFraction: number
): number {
  // Cells killed = dosage × currentCells × killFraction
  return dosage * currentCells * killFraction;
}

/**
 * Determines the phase label after chemotherapy treatment.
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
  if (currentVolume < originalVolume * 0.8) {
    return 'Regression';
  }

  // Stable disease (within 5%)
  if (Math.abs(currentVolume - previousVolume) / previousVolume < 0.05) {
    return 'Plateau';
  }

  // Growing despite treatment (resistance or suboptimal dosing)
  return 'Linear Growth';
}

/**
 * Applies chemotherapy treatment to a tumor growth simulation.
 *
 * The log-kill model is applied at each treatment cycle, reducing
 * tumor volume by the calculated kill fraction.
 *
 * @param simulation - The tumor growth simulation output
 * @param config - Chemotherapy treatment configuration
 * @returns Modified simulation with treatment effects applied
 *
 * @example
 * const chemo: ChemotherapyConfig = {
 *   type: 'chemotherapy',
 *   killFraction: 0.9,    // 90% kill rate
 *   dosage: 1.0,          // Full dose
 *   cycles: 6,            // 6 treatment cycles
 *   startDay: 14,         // Start after 2 weeks
 *   frequency: 21         // Every 3 weeks
 * };
 * const treatedSimulation = applyChemotherapy(growthSimulation, chemo);
 */
export function applyChemotherapy(
  simulation: SimulationOutput,
  config: ChemotherapyConfig
): SimulationOutput {
  const {
    killFraction,
    dosage,
    cycles,
    startDay,
    frequency,
  } = config;

  // Validate inputs
  if (killFraction < 0 || killFraction > 1) {
    throw new Error('Kill fraction must be between 0 and 1');
  }
  if (dosage < 0) {
    throw new Error('Dosage must be non-negative');
  }
  if (cycles <= 0) {
    throw new Error('Number of cycles must be positive');
  }

  // Create set of treatment days
  const treatmentDays = new Set<number>();
  for (let i = 0; i < cycles; i++) {
    treatmentDays.add(startDay + i * frequency);
  }

  // Apply treatment to simulation data
  const treatedData: SimulationDataPoint[] = [];
  let accumulatedReduction = 1.0; // Multiplicative reduction factor
  const originalVolume = simulation.data[0].y;

  for (const point of simulation.data) {
    const dayIndex = Math.round(point.t);

    // Check if this is a treatment day
    if (treatmentDays.has(dayIndex)) {
      // Calculate cells killed
      const cellsKilled = calculateCellsKilled(point.y, dosage, killFraction);
      const survivalFraction = Math.max(0, 1 - cellsKilled / point.y);
      accumulatedReduction *= survivalFraction;
      treatmentDays.delete(dayIndex); // Ensure each cycle only applied once
    }

    // Apply accumulated reduction
    let currentVolume = point.y * accumulatedReduction;

    // Ensure volume doesn't go below minimal threshold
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

  // Estimate growth rate from recent data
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
