/**
 * Logistic Growth Model for Tumor Simulation
 *
 * Biology Background:
 * The logistic growth model incorporates carrying capacity, representing the
 * maximum tumor size sustainable by available resources (nutrients, oxygen, space).
 * As the tumor approaches carrying capacity, growth rate decreases due to:
 * - Competition for nutrients
 * - Hypoxia in the tumor core
 * - Mechanical constraints
 * - Waste accumulation
 *
 * Mathematical Model:
 * dV/dt = r * V * (1 - V/K)
 *
 * Where:
 * - V = tumor volume (mm³)
 * - r = intrinsic growth rate (per day)
 * - K = carrying capacity (maximum sustainable volume, mm³)
 *
 * Analytical Solution:
 * V(t) = K / (1 + (K/V₀ - 1) * e^(-r*t))
 *
 * Key Properties:
 * - Inflection point at V = K/2 (maximum growth rate)
 * - Asymptotic approach to carrying capacity
 * - S-shaped (sigmoidal) growth curve
 *
 * Clinical Relevance:
 * - Better for solid tumors with clear spatial constraints
 * - Models tumor dormancy at carrying capacity
 */

import type { SimulationConfig, SimulationOutput, PhaseLabel } from '@/types/engine-types';
import { solve, calculateDoublingTime } from '../solver';

/**
 * Creates the logistic growth derivative function.
 *
 * @param growthRate - The intrinsic growth rate r (per day)
 * @param carryingCapacity - Maximum sustainable tumor volume K (mm³)
 * @returns The derivative function dV/dt = r * V * (1 - V/K)
 */
function createLogisticDerivative(
  growthRate: number,
  carryingCapacity: number
): (t: number, V: number) => number {
  return (_t: number, V: number): number => {
    // Handle edge case: at or above carrying capacity
    if (V >= carryingCapacity) {
      return 0;
    }

    return growthRate * V * (1 - V / carryingCapacity);
  };
}

/**
 * Determines the growth phase based on tumor behavior relative to carrying capacity.
 *
 * @param currentVolume - Current tumor volume
 * @param previousVolume - Previous tumor volume
 * @param carryingCapacity - Maximum sustainable volume
 * @param initialVolume - Initial tumor volume
 * @returns The appropriate phase label
 */
function determinePhase(
  currentVolume: number,
  previousVolume: number,
  carryingCapacity: number,
  initialVolume: number
): PhaseLabel {
  const volumeChange = currentVolume - previousVolume;
  const fractionOfCapacity = currentVolume / carryingCapacity;

  // Tumor is shrinking
  if (volumeChange < 0) {
    return 'Regression';
  }

  // Near carrying capacity (>95%), growth has essentially stopped
  if (fractionOfCapacity > 0.95) {
    return 'Plateau';
  }

  // Very early growth with minimal change
  const relativeChange = previousVolume > 0 ? volumeChange / previousVolume : 0;
  if (relativeChange < 0.001 && currentVolume < initialVolume * 1.1) {
    return 'Lag Phase';
  }

  // Below inflection point (V < K/2): accelerating growth
  if (fractionOfCapacity < 0.5) {
    return 'Exponential Growth';
  }

  // Above inflection point (V > K/2): decelerating but still growing
  return 'Linear Growth';
}

/**
 * Simulates tumor growth using the logistic model.
 *
 * The logistic model captures resource-limited growth, where the tumor
 * grows exponentially at first but slows as it approaches carrying capacity.
 *
 * @param config - Simulation configuration parameters
 * @returns Simulation output including trajectory data, doubling time, and phase
 *
 * @example
 * const config: SimulationConfig = {
 *   modelType: 'logistic',
 *   initialVolume: 1,
 *   growthRate: 0.1,
 *   carryingCapacity: 10000,
 *   timeStep: 0.1,
 *   totalDays: 200
 * };
 * const result = logisticGrowth(config);
 */
export function logisticGrowth(config: SimulationConfig): SimulationOutput {
  const {
    initialVolume,
    growthRate,
    carryingCapacity,
    timeStep,
    totalDays,
  } = config;

  // Validate carrying capacity
  if (carryingCapacity <= 0) {
    throw new Error('Carrying capacity must be positive');
  }

  // Calculate number of integration steps
  const totalSteps = Math.ceil(totalDays / timeStep);

  // Create the derivative function
  const derivative = createLogisticDerivative(growthRate, carryingCapacity);

  // Solve the ODE using RK4
  const data = solve(derivative, initialVolume, timeStep, totalSteps);

  // Get final state
  const finalVolume = data[data.length - 1].y;

  // Calculate current growth rate (dV/dt at final volume)
  const currentGrowthRate = growthRate * finalVolume * (1 - finalVolume / carryingCapacity);

  // Calculate doubling time (may be infinite if near carrying capacity)
  const doublingTime = calculateDoublingTime(finalVolume, currentGrowthRate);

  // Determine current phase
  const previousVolume = data.length > 1 ? data[data.length - 2].y : initialVolume;
  const phaseLabel = determinePhase(finalVolume, previousVolume, carryingCapacity, initialVolume);

  return {
    data,
    doublingTime,
    phaseLabel,
    modelType: 'logistic',
    finalVolume,
  };
}
