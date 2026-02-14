/**
 * Runge-Kutta 4th Order (RK4) ODE Solver
 *
 * The RK4 method is a numerical technique for solving ordinary differential equations.
 * It's widely used in computational biology for modeling tumor growth dynamics because
 * it provides excellent accuracy while remaining computationally efficient.
 *
 * Mathematical Background:
 * Given dy/dt = f(t, y), the RK4 method approximates y(t + h) using four slopes:
 *   k1 = f(t, y)                    - slope at the beginning
 *   k2 = f(t + h/2, y + h*k1/2)     - slope at midpoint using k1
 *   k3 = f(t + h/2, y + h*k2/2)     - slope at midpoint using k2
 *   k4 = f(t + h, y + h*k3)         - slope at the end
 *
 * The weighted average: y(t+h) = y(t) + (h/6)(k1 + 2*k2 + 2*k3 + k4)
 *
 * This achieves 4th-order accuracy, meaning the local truncation error is O(h⁵).
 */

import type {
  DerivativeFunction,
  SimulationDataPoint,
  VectorDerivativeFunction,
  MultiVariableDataPoint,
} from '@/types/engine-types';

/**
 * Performs a single RK4 step to advance the solution from t to t + h.
 *
 * @param f - The derivative function dy/dt = f(t, y)
 * @param t - Current time
 * @param y - Current value
 * @param h - Time step size
 * @returns The new value of y at time t + h
 */
export function rk4Step(
  f: DerivativeFunction,
  t: number,
  y: number,
  h: number
): number {
  const k1 = f(t, y);
  const k2 = f(t + h / 2, y + (h * k1) / 2);
  const k3 = f(t + h / 2, y + (h * k2) / 2);
  const k4 = f(t + h, y + h * k3);

  return y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
}

/**
 * Solves an ordinary differential equation using the 4th-order Runge-Kutta method.
 *
 * This solver is generic and works with any derivative function of the form dy/dt = f(t, y).
 * In tumor growth modeling:
 * - y represents tumor volume (mm³)
 * - t represents time (days)
 * - f(t, y) represents the growth rate at a given time and volume
 *
 * @param derivative - The derivative function f(t, y) defining dy/dt
 * @param initialValue - The initial condition y(0)
 * @param timeStep - The integration step size (h) in days
 * @param totalSteps - Total number of steps to compute
 * @returns Array of {t, y} pairs representing the solution trajectory
 *
 * @example
 * // Solve exponential growth: dy/dt = 0.1 * y
 * const growthRate = 0.1;
 * const derivative = (t: number, y: number) => growthRate * y;
 * const solution = solve(derivative, 1.0, 0.1, 100);
 */
export function solve(
  derivative: DerivativeFunction,
  initialValue: number,
  timeStep: number,
  totalSteps: number
): SimulationDataPoint[] {
  // Validate inputs
  if (timeStep <= 0) {
    throw new Error('Time step must be positive');
  }
  if (totalSteps < 0) {
    throw new Error('Total steps must be non-negative');
  }
  if (!Number.isFinite(initialValue)) {
    throw new Error('Initial value must be finite');
  }

  const results: SimulationDataPoint[] = [];

  let t = 0;
  let y = initialValue;

  // Store initial condition
  results.push({ t, y });

  // Integrate forward in time
  for (let step = 0; step < totalSteps; step++) {
    y = rk4Step(derivative, t, y, timeStep);
    t += timeStep;

    // Ensure volume doesn't go negative (physically impossible)
    y = Math.max(0, y);

    results.push({ t, y });
  }

  return results;
}

/**
 * Calculates the tumor doubling time based on current volume and growth rate.
 *
 * Doubling time is a key clinical metric that indicates how aggressive a tumor is.
 * For exponential growth: T_d = ln(2) / r
 * For more complex models, we estimate it from the instantaneous growth rate.
 *
 * @param currentVolume - Current tumor volume in mm³
 * @param growthRateAtVolume - The instantaneous growth rate dV/dt at current volume
 * @returns Doubling time in days, or Infinity if growth rate is zero/negative
 */
export function calculateDoublingTime(
  currentVolume: number,
  growthRateAtVolume: number
): number {
  if (currentVolume <= 0 || growthRateAtVolume <= 0) {
    return Infinity;
  }

  // Instantaneous doubling time: T_d = V * ln(2) / (dV/dt)
  // This gives us how long it would take to double at the current rate
  const doublingTime = (currentVolume * Math.LN2) / growthRateAtVolume;

  return doublingTime;
}

/**
 * Estimates the tumor growth rate from recent data points.
 *
 * Uses linear regression on log-transformed volumes to estimate
 * the effective exponential growth rate from simulation data.
 *
 * @param recentPoints - Array of recent simulation data points (at least 2)
 * @returns Estimated growth rate (per day)
 */
export function estimateGrowthRate(
  recentPoints: SimulationDataPoint[]
): number {
  if (recentPoints.length < 2) {
    return 0;
  }

  // Filter out zero or negative volumes
  const validPoints = recentPoints.filter((p) => p.y > 0);
  if (validPoints.length < 2) {
    return 0;
  }

  // Use first and last points to estimate rate
  const first = validPoints[0];
  const last = validPoints[validPoints.length - 1];

  const dt = last.t - first.t;
  if (dt <= 0) {
    return 0;
  }

  // r = ln(V2/V1) / (t2 - t1)
  const rate = Math.log(last.y / first.y) / dt;

  return rate;
}

// =============================================================================
// MULTI-VARIABLE ODE SOLVER (Vector RK4)
// =============================================================================

/**
 * Performs a single RK4 step for multi-variable systems.
 *
 * Extends the scalar RK4 method to handle systems of ODEs:
 * dy₁/dt = f₁(t, y₁, y₂, ..., yₙ)
 * dy₂/dt = f₂(t, y₁, y₂, ..., yₙ)
 * ...
 *
 * @param f - Vector derivative function dy/dt = f(t, y)
 * @param t - Current time
 * @param y - Current state vector [y₁, y₂, ...]
 * @param h - Time step size
 * @returns New state vector at time t + h
 */
export function rk4StepVector(
  f: VectorDerivativeFunction,
  t: number,
  y: number[],
  h: number
): number[] {
  const n = y.length;

  // k1 = f(t, y)
  const k1 = f(t, y);

  // k2 = f(t + h/2, y + h*k1/2)
  const y2 = y.map((yi, i) => yi + (h * k1[i]) / 2);
  const k2 = f(t + h / 2, y2);

  // k3 = f(t + h/2, y + h*k2/2)
  const y3 = y.map((yi, i) => yi + (h * k2[i]) / 2);
  const k3 = f(t + h / 2, y3);

  // k4 = f(t + h, y + h*k3)
  const y4 = y.map((yi, i) => yi + h * k3[i]);
  const k4 = f(t + h, y4);

  // y(t+h) = y(t) + (h/6)(k1 + 2*k2 + 2*k3 + k4)
  const result: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    result[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }

  return result;
}

/**
 * Solves a system of ODEs using 4th-order Runge-Kutta method.
 *
 * This solver handles multi-variable systems needed for:
 * - Drug resistance modeling (sensitive vs resistant cells)
 * - Tumor heterogeneity (multiple cell populations)
 * - Immune-tumor interactions (Kuznetsov model)
 *
 * @param derivative - Vector derivative function f(t, y) defining dy/dt
 * @param initialValues - Initial condition vector [y₁(0), y₂(0), ...]
 * @param timeStep - Integration step size (h) in days
 * @param totalSteps - Total number of steps to compute
 * @returns Array of {t, y[]} pairs representing the solution trajectory
 *
 * @example
 * // Solve Lotka-Volterra (predator-prey):
 * // dx/dt = αx - βxy
 * // dy/dt = δxy - γy
 * const derivative = (t, [x, y]) => [
 *   0.1 * x - 0.02 * x * y,  // prey
 *   0.01 * x * y - 0.1 * y   // predator
 * ];
 * const solution = solveVector(derivative, [100, 10], 0.1, 1000);
 */
export function solveVector(
  derivative: VectorDerivativeFunction,
  initialValues: number[],
  timeStep: number,
  totalSteps: number
): MultiVariableDataPoint[] {
  // Validate inputs
  if (timeStep <= 0) {
    throw new Error('Time step must be positive');
  }
  if (totalSteps < 0) {
    throw new Error('Total steps must be non-negative');
  }
  if (initialValues.length === 0) {
    throw new Error('Initial values array must not be empty');
  }
  if (!initialValues.every(Number.isFinite)) {
    throw new Error('All initial values must be finite');
  }

  const results: MultiVariableDataPoint[] = [];

  let t = 0;
  let y = [...initialValues]; // Clone to avoid mutation

  // Store initial condition
  results.push({ t, y: [...y] });

  // Integrate forward in time
  for (let step = 0; step < totalSteps; step++) {
    y = rk4StepVector(derivative, t, y, timeStep);
    t += timeStep;

    // Ensure all values don't go negative (physically impossible)
    y = y.map((val) => Math.max(0, val));

    results.push({ t, y: [...y] });
  }

  return results;
}
