/**
 * Exponential Growth Model for Tumor Simulation
 *
 * Biology Background:
 * The exponential growth model assumes that tumor cells divide at a constant rate
 * without any constraints. This model is most appropriate for:
 * - Very early-stage tumors with abundant resources
 * - Leukemias and other liquid tumors
 * - Short-term predictions when the tumor is far from carrying capacity
 *
 * Mathematical Model:
 * dV/dt = r * V
 *
 * Where:
 * - V = tumor volume (mm³)
 * - r = intrinsic growth rate (per day)
 * - t = time (days)
 *
 * Analytical Solution:
 * V(t) = V₀ * e^(r*t)
 *
 * Doubling Time:
 * T_d = ln(2) / r
 *
 * Limitations:
 * - Does not account for resource limitations
 * - Predicts infinite growth, which is biologically impossible
 * - Only accurate for early-phase tumor growth
 */

import type { SimulationConfig, SimulationOutput, PhaseLabel } from '@/types/engine-types';
import { solve, calculateDoublingTime } from '../solver';

/**
 * Creates the exponential growth derivative function.
 *
 * @param growthRate - The intrinsic growth rate r (per day)
 * @returns The derivative function dV/dt = r * V
 */
function createExponentialDerivative(growthRate: number): (t: number, V: number) => number {
  return (_t: number, V: number): number => {
    return growthRate * V;
  };
}

/**
 * Determines the growth phase based on current tumor behavior.
 *
 * For exponential growth, we're typically in exponential phase,
 * but we can detect lag phase at very early times or if volume is static.
 *
 * @param currentVolume - Current tumor volume
 * @param previousVolume - Previous tumor volume (one time step earlier)
 * @param initialVolume - Initial tumor volume
 * @returns The appropriate phase label
 */
function determinePhase(
  currentVolume: number,
  previousVolume: number,
  initialVolume: number
): PhaseLabel {
  const volumeChange = currentVolume - previousVolume;
  const relativeChange = volumeChange / previousVolume;

  // If volume is decreasing, tumor is regressing
  if (volumeChange < 0) {
    return 'Regression';
  }

  // If very little change, might be in lag phase
  if (relativeChange < 0.001 && currentVolume < initialVolume * 1.1) {
    return 'Lag Phase';
  }

  // Exponential growth is the default for this model
  return 'Exponential Growth';
}

/**
 * Simulates tumor growth using the exponential model.
 *
 * The exponential model is characterized by unlimited, constant-rate growth.
 * Each cell divides at a constant rate regardless of the tumor size.
 *
 * @param config - Simulation configuration parameters
 * @returns Simulation output including trajectory data, doubling time, and phase
 *
 * @example
 * const config: SimulationConfig = {
 *   modelType: 'exponential',
 *   initialVolume: 1,
 *   growthRate: 0.1,
 *   carryingCapacity: 10000, // Not used in exponential model
 *   timeStep: 0.1,
 *   totalDays: 100
 * };
 * const result = exponentialGrowth(config);
 */
export function exponentialGrowth(config: SimulationConfig): SimulationOutput {
  const {
    initialVolume,
    growthRate,
    timeStep,
    totalDays,
  } = config;

  // Calculate number of integration steps
  const totalSteps = Math.ceil(totalDays / timeStep);

  // Create the derivative function
  const derivative = createExponentialDerivative(growthRate);

  // Solve the ODE using RK4
  const data = solve(derivative, initialVolume, timeStep, totalSteps);

  // Get final state
  const finalVolume = data[data.length - 1].y;

  // Calculate current growth rate (dV/dt at final volume)
  const currentGrowthRate = growthRate * finalVolume;

  // Calculate doubling time
  const doublingTime = calculateDoublingTime(finalVolume, currentGrowthRate);

  // Determine current phase
  const previousVolume = data.length > 1 ? data[data.length - 2].y : initialVolume;
  const phaseLabel = determinePhase(finalVolume, previousVolume, initialVolume);

  return {
    data,
    doublingTime,
    phaseLabel,
    modelType: 'exponential',
    finalVolume,
  };
}
