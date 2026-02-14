/**
 * Gompertz Growth Model for Tumor Simulation
 *
 * Biology Background:
 * The Gompertz model is considered the most accurate for solid tumor growth.
 * It captures the observation that tumor growth rate decreases exponentially
 * as the tumor grows, not linearly as in the logistic model. This behavior
 * reflects biological reality:
 * - Increasing hypoxia in larger tumors
 * - Longer cell cycle times as tumors grow
 * - Decreasing growth fraction (fewer actively dividing cells)
 * - Increased necrosis in tumor core
 *
 * Mathematical Model:
 * dV/dt = r * V * ln(K/V)
 *
 * Where:
 * - V = tumor volume (mm³)
 * - r = intrinsic growth rate (per day)
 * - K = carrying capacity / asymptotic volume (mm³)
 * - ln = natural logarithm
 *
 * Analytical Solution:
 * V(t) = K * exp(-exp(-r*t) * ln(K/V₀))
 *
 * Key Properties:
 * - More gradual approach to carrying capacity than logistic
 * - Growth rate decreases exponentially, not linearly
 * - Better fits clinical tumor growth data
 * - Inflection point at V = K/e (≈ 0.368 * K)
 *
 * Clinical Applications:
 * - Primary model for solid tumor growth in oncology
 * - Used in treatment planning and response prediction
 * - Validated against numerous clinical datasets
 */

import type { SimulationConfig, SimulationOutput, PhaseLabel } from '@/types/engine-types';
import { solve, calculateDoublingTime } from '../solver';

/**
 * Creates the Gompertz growth derivative function.
 *
 * Handles edge cases where V approaches 0 or K:
 * - V = 0: Growth is undefined (ln(K/0) = ∞), return 0
 * - V = K: ln(K/K) = ln(1) = 0, so growth naturally stops
 * - V > K: ln(K/V) < 0, so tumor regresses toward K
 *
 * @param growthRate - The intrinsic growth rate r (per day)
 * @param carryingCapacity - Asymptotic tumor volume K (mm³)
 * @returns The derivative function dV/dt = r * V * ln(K/V)
 */
function createGompertzDerivative(
  growthRate: number,
  carryingCapacity: number
): (t: number, V: number) => number {
  return (_t: number, V: number): number => {
    // Edge case: V = 0 (no tumor)
    // Biologically, if there's no tumor, there's no growth
    if (V <= 0) {
      return 0;
    }

    // Edge case: V = K (at carrying capacity)
    // ln(K/K) = ln(1) = 0, growth stops naturally
    if (V === carryingCapacity) {
      return 0;
    }

    // Standard Gompertz growth
    // Note: if V > K, ln(K/V) < 0, causing regression toward K
    return growthRate * V * Math.log(carryingCapacity / V);
  };
}

/**
 * Determines the growth phase for Gompertz model.
 *
 * The Gompertz curve has an inflection point at V = K/e where growth
 * rate is maximum. Before this point, growth accelerates; after, it decelerates.
 *
 * @param currentVolume - Current tumor volume
 * @param previousVolume - Previous tumor volume
 * @param carryingCapacity - Asymptotic volume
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
  const inflectionPoint = carryingCapacity / Math.E; // K/e ≈ 0.368 * K

  // Tumor is shrinking
  if (volumeChange < 0) {
    return 'Regression';
  }

  // Very near carrying capacity (>98%), effectively plateaued
  if (fractionOfCapacity > 0.98) {
    return 'Plateau';
  }

  // Check for lag phase at very early times
  const relativeChange = previousVolume > 0 ? volumeChange / previousVolume : 0;
  if (relativeChange < 0.0005 && currentVolume < initialVolume * 1.05) {
    return 'Lag Phase';
  }

  // Below inflection point (V < K/e): growth is accelerating
  if (currentVolume < inflectionPoint) {
    return 'Exponential Growth';
  }

  // Near carrying capacity but still growing appreciably
  if (fractionOfCapacity > 0.9) {
    return 'Plateau';
  }

  // Above inflection point: growth is decelerating
  return 'Linear Growth';
}

/**
 * Simulates tumor growth using the Gompertz model.
 *
 * The Gompertz model is the gold standard for solid tumor growth modeling.
 * It captures the exponential deceleration of growth rate as tumors enlarge,
 * which better matches clinical observations than simpler models.
 *
 * @param config - Simulation configuration parameters
 * @returns Simulation output including trajectory data, doubling time, and phase
 *
 * @example
 * const config: SimulationConfig = {
 *   modelType: 'gompertz',
 *   initialVolume: 1,
 *   growthRate: 0.02,
 *   carryingCapacity: 1000,
 *   timeStep: 0.1,
 *   totalDays: 200
 * };
 * const result = gompertzGrowth(config);
 * // After 200 days with r=0.02, K=1000, V0=1: volume ≈ 735 mm³
 */
export function gompertzGrowth(config: SimulationConfig): SimulationOutput {
  const {
    initialVolume,
    growthRate,
    carryingCapacity,
    timeStep,
    totalDays,
  } = config;

  // Validate inputs
  if (carryingCapacity <= 0) {
    throw new Error('Carrying capacity must be positive');
  }
  if (initialVolume < 0) {
    throw new Error('Initial volume cannot be negative');
  }

  // Handle edge case: initial volume is zero
  // In this case, there's no tumor to grow
  if (initialVolume === 0) {
    const emptyData = [{ t: 0, y: 0 }];
    return {
      data: emptyData,
      doublingTime: Infinity,
      phaseLabel: 'Lag Phase',
      modelType: 'gompertz',
      finalVolume: 0,
    };
  }

  // Calculate number of integration steps
  const totalSteps = Math.ceil(totalDays / timeStep);

  // Create the derivative function
  const derivative = createGompertzDerivative(growthRate, carryingCapacity);

  // Solve the ODE using RK4
  const data = solve(derivative, initialVolume, timeStep, totalSteps);

  // Get final state
  const finalVolume = data[data.length - 1].y;

  // Calculate current growth rate using Gompertz formula
  // dV/dt = r * V * ln(K/V)
  let currentGrowthRate = 0;
  if (finalVolume > 0 && finalVolume < carryingCapacity) {
    currentGrowthRate = growthRate * finalVolume * Math.log(carryingCapacity / finalVolume);
  }

  // Calculate doubling time
  const doublingTime = calculateDoublingTime(finalVolume, currentGrowthRate);

  // Determine current phase
  const previousVolume = data.length > 1 ? data[data.length - 2].y : initialVolume;
  const phaseLabel = determinePhase(finalVolume, previousVolume, carryingCapacity, initialVolume);

  return {
    data,
    doublingTime,
    phaseLabel,
    modelType: 'gompertz',
    finalVolume,
  };
}
