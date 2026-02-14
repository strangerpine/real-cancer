/**
 * Drug Resistance Emergence Model
 *
 * Biology Background:
 * Drug resistance is a major challenge in cancer treatment. Tumors contain
 * heterogeneous populations of cells, and under treatment pressure, resistant
 * clones are selected for and eventually dominate the tumor.
 *
 * Mechanisms of Resistance:
 * 1. Pre-existing (Intrinsic): Some cells are resistant before treatment
 * 2. Acquired: Cells develop resistance through mutations during treatment
 * 3. Adaptive: Cells temporarily adapt to drugs via epigenetic changes
 *
 * Mathematical Model:
 * Two-population model with mutation:
 *
 * dS/dt = rs*S*(1 - (S+R)/K) - μ*S - kill*S    [Sensitive cells]
 * dR/dt = rr*R*(1 - (S+R)/K) + μ*S             [Resistant cells]
 *
 * Where:
 * - S = sensitive cell population (mm³)
 * - R = resistant cell population (mm³)
 * - rs = growth rate of sensitive cells
 * - rr = growth rate of resistant cells (often lower - fitness cost)
 * - K = shared carrying capacity
 * - μ = mutation rate (sensitive → resistant)
 * - kill = treatment-induced kill rate (only affects S)
 *
 * Key Behaviors:
 * - Without treatment: S dominates due to higher growth rate
 * - With treatment: R selected for, eventually dominates
 * - Higher mutation rate = faster resistance emergence
 *
 * Clinical Relevance:
 * - Explains relapse after initial response
 * - Informs treatment scheduling (drug holidays)
 * - Supports combination therapy rationale
 */

import type {
  DrugResistanceConfig,
  DrugResistanceOutput,
  VectorDerivativeFunction,
  ChemotherapyConfig,
} from '@/types/engine-types';
// solveVector not used here - inline RK4 stepping for time-varying treatment

/**
 * Creates the derivative function for the drug resistance model.
 *
 * @param sensitiveGrowthRate - Growth rate of sensitive cells
 * @param resistantGrowthRate - Growth rate of resistant cells
 * @param carryingCapacity - Shared carrying capacity
 * @param mutationRate - Rate of mutation from S to R
 * @param treatmentKillRate - Treatment-induced kill rate (applied to S only)
 * @returns Vector derivative function for the 2D ODE system
 */
function createResistanceDerivative(
  sensitiveGrowthRate: number,
  resistantGrowthRate: number,
  carryingCapacity: number,
  mutationRate: number,
  treatmentKillRate: number
): VectorDerivativeFunction {
  return (_t: number, y: number[]): number[] => {
    const S = y[0]; // Sensitive population
    const R = y[1]; // Resistant population
    const total = S + R;

    // Logistic growth term: (1 - total/K)
    const capacityFactor = Math.max(0, 1 - total / carryingCapacity);

    // dS/dt = rs*S*(1 - (S+R)/K) - μ*S - kill*S
    const dSdt =
      sensitiveGrowthRate * S * capacityFactor - // Growth
      mutationRate * S - // Mutation loss
      treatmentKillRate * S; // Treatment kill

    // dR/dt = rr*R*(1 - (S+R)/K) + μ*S
    const dRdt =
      resistantGrowthRate * R * capacityFactor + // Growth
      mutationRate * S; // Mutation gain

    return [dSdt, dRdt];
  };
}

/**
 * Calculates treatment kill rate based on chemotherapy schedule.
 *
 * Returns the effective daily kill rate based on whether treatment
 * is being applied on this day.
 *
 * @param t - Current time (days)
 * @param config - Chemotherapy configuration
 * @returns Kill rate for sensitive cells (per day)
 */
function getTreatmentKillRate(t: number, config: ChemotherapyConfig): number {
  const { startDay, cycles, frequency, killFraction, dosage } = config;

  // Check if treatment is active on this day
  for (let i = 0; i < cycles; i++) {
    const treatmentDay = startDay + i * frequency;
    // Treatment window: drug effect lasts ~3 days per cycle
    if (t >= treatmentDay && t < treatmentDay + 3) {
      // Distribute the kill fraction over the treatment window
      return (killFraction * dosage) / 3;
    }
  }

  return 0; // No treatment active
}

/**
 * Simulates drug resistance emergence during chemotherapy.
 *
 * Models the evolution of sensitive and resistant cell populations
 * over time as treatment is applied.
 *
 * @param config - Drug resistance model configuration
 * @returns Simulation output with both population trajectories
 *
 * @example
 * const config: DrugResistanceConfig = {
 *   type: 'drug-resistance',
 *   initialResistantFraction: 0.01,  // 1% initially resistant
 *   mutationRate: 0.001,             // 0.1% per day mutation rate
 *   sensitiveGrowthRate: 0.05,       // Fast-growing sensitive cells
 *   resistantGrowthRate: 0.03,       // Slower resistant cells (fitness cost)
 *   carryingCapacity: 10000,
 *   treatment: {
 *     type: 'chemotherapy',
 *     killFraction: 0.9,
 *     dosage: 1.0,
 *     cycles: 6,
 *     startDay: 30,
 *     frequency: 21
 *   }
 * };
 * const result = simulateDrugResistance(config, 0.1, 365);
 */
export function simulateDrugResistance(
  config: DrugResistanceConfig,
  timeStep: number = 0.1,
  totalDays: number = 365
): DrugResistanceOutput {
  const {
    initialResistantFraction,
    mutationRate,
    sensitiveGrowthRate,
    resistantGrowthRate,
    carryingCapacity,
    treatment,
  } = config;

  // Validate inputs
  if (initialResistantFraction < 0 || initialResistantFraction > 1) {
    throw new Error('Initial resistant fraction must be between 0 and 1');
  }
  if (mutationRate < 0) {
    throw new Error('Mutation rate must be non-negative');
  }
  if (sensitiveGrowthRate < 0 || resistantGrowthRate < 0) {
    throw new Error('Growth rates must be non-negative');
  }

  // Calculate initial populations
  const initialTotal = 1.0; // Start with 1 mm³ total volume
  const initialResistant = initialTotal * initialResistantFraction;
  const initialSensitive = initialTotal - initialResistant;
  const initialValues = [initialSensitive, initialResistant];

  // We need to solve with time-varying treatment
  // Create a piecewise simulation for each treatment window
  const results: { t: number; y: number[] }[] = [];
  let currentTime = 0;
  let currentState = [...initialValues];

  results.push({ t: currentTime, y: [...currentState] });

  // Step through time, updating treatment status
  while (currentTime < totalDays) {
    const killRate = getTreatmentKillRate(currentTime, treatment);

    const derivative = createResistanceDerivative(
      sensitiveGrowthRate,
      resistantGrowthRate,
      carryingCapacity,
      mutationRate,
      killRate
    );

    // Take one step
    const k1 = derivative(currentTime, currentState);
    const k2 = derivative(
      currentTime + timeStep / 2,
      currentState.map((y, i) => y + (timeStep * k1[i]) / 2)
    );
    const k3 = derivative(
      currentTime + timeStep / 2,
      currentState.map((y, i) => y + (timeStep * k2[i]) / 2)
    );
    const k4 = derivative(
      currentTime + timeStep,
      currentState.map((y, i) => y + timeStep * k3[i])
    );

    currentState = currentState.map((y, i) =>
      Math.max(0, y + (timeStep / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
    );

    currentTime += timeStep;

    // Store results at reasonable intervals
    if (results.length < totalDays * 10) {
      results.push({ t: currentTime, y: [...currentState] });
    }
  }

  // Calculate final metrics
  const finalState = results[results.length - 1].y;
  const finalSensitive = finalState[0];
  const finalResistant = finalState[1];
  const finalTotal = finalSensitive + finalResistant;
  const finalResistantFraction =
    finalTotal > 0 ? finalResistant / finalTotal : 0;

  // Find when resistant cells become dominant (>50% of population)
  let resistanceDominanceDay: number | null = null;
  for (const point of results) {
    const total = point.y[0] + point.y[1];
    if (total > 0 && point.y[1] / total > 0.5) {
      resistanceDominanceDay = point.t;
      break;
    }
  }

  return {
    data: results,
    populationLabels: ['sensitive', 'resistant'],
    finalSensitiveVolume: finalSensitive,
    finalResistantVolume: finalResistant,
    finalTotalVolume: finalTotal,
    finalResistantFraction,
    resistanceDominanceDay,
  };
}

/**
 * Calculates the time to resistance emergence for given parameters.
 *
 * Uses an analytical approximation for when resistant cells will dominate.
 *
 * @param initialResistantFraction - Initial fraction of resistant cells
 * @param mutationRate - Mutation rate (per day)
 * @param sensitiveGrowthRate - Growth rate of sensitive cells
 * @param resistantGrowthRate - Growth rate of resistant cells
 * @param treatmentKillRate - Average kill rate during treatment
 * @returns Estimated days until resistance dominates
 */
export function estimateTimeToResistance(
  initialResistantFraction: number,
  _mutationRate: number, // Reserved for future use in more complex models
  sensitiveGrowthRate: number,
  resistantGrowthRate: number,
  treatmentKillRate: number
): number {
  // Under treatment, effective growth rates become:
  // Sensitive: rs - kill (often negative = net death)
  // Resistant: rr (unaffected)
  const netSensitiveGrowth = sensitiveGrowthRate - treatmentKillRate;

  // If treatment kills faster than growth, sensitive cells decline
  if (netSensitiveGrowth < resistantGrowthRate) {
    // The ratio R/S grows exponentially at rate (rr - (rs - kill))
    const selectionRate = resistantGrowthRate - netSensitiveGrowth;

    // Time for R to go from initialFraction to 0.5 (dominance)
    // R(t)/S(t) = R0/S0 * exp(selectionRate * t)
    // When R/(R+S) = 0.5, R/S = 1
    // So: initialFraction/(1-initialFraction) * exp(selectionRate * t) = 1
    // t = ln((1-f)/f) / selectionRate
    const f = initialResistantFraction;
    if (f > 0 && f < 1 && selectionRate > 0) {
      return Math.log((1 - f) / f) / selectionRate;
    }
  }

  return Infinity; // Resistance won't dominate under these conditions
}

/**
 * Creates a standard drug resistance scenario.
 *
 * @param scenario - Pre-defined clinical scenario
 * @returns Configured drug resistance model
 */
export function createResistanceScenario(
  scenario: 'typical' | 'aggressive' | 'slow' | 'pre-existing'
): DrugResistanceConfig {
  const scenarios: Record<typeof scenario, DrugResistanceConfig> = {
    typical: {
      type: 'drug-resistance',
      initialResistantFraction: 0.001, // 0.1% pre-existing
      mutationRate: 0.0001, // ~0.01% per day
      sensitiveGrowthRate: 0.04,
      resistantGrowthRate: 0.025, // 38% fitness cost
      carryingCapacity: 10000,
      treatment: {
        type: 'chemotherapy',
        killFraction: 0.8,
        dosage: 1.0,
        cycles: 6,
        startDay: 30,
        frequency: 21,
      },
    },
    aggressive: {
      type: 'drug-resistance',
      initialResistantFraction: 0.01, // 1% pre-existing
      mutationRate: 0.001, // Higher mutation rate
      sensitiveGrowthRate: 0.06, // Fast-growing cancer
      resistantGrowthRate: 0.05, // Low fitness cost
      carryingCapacity: 15000,
      treatment: {
        type: 'chemotherapy',
        killFraction: 0.9,
        dosage: 1.0,
        cycles: 8,
        startDay: 14,
        frequency: 14,
      },
    },
    slow: {
      type: 'drug-resistance',
      initialResistantFraction: 0.0001, // 0.01% pre-existing
      mutationRate: 0.00001, // Low mutation rate
      sensitiveGrowthRate: 0.02,
      resistantGrowthRate: 0.01, // High fitness cost
      carryingCapacity: 5000,
      treatment: {
        type: 'chemotherapy',
        killFraction: 0.7,
        dosage: 0.8,
        cycles: 4,
        startDay: 60,
        frequency: 28,
      },
    },
    'pre-existing': {
      type: 'drug-resistance',
      initialResistantFraction: 0.1, // 10% pre-existing (high)
      mutationRate: 0.0005,
      sensitiveGrowthRate: 0.04,
      resistantGrowthRate: 0.035, // Low fitness cost
      carryingCapacity: 10000,
      treatment: {
        type: 'chemotherapy',
        killFraction: 0.85,
        dosage: 1.0,
        cycles: 6,
        startDay: 30,
        frequency: 21,
      },
    },
  };

  return scenarios[scenario];
}
