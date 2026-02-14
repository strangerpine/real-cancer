/**
 * Tumor Heterogeneity Model - Two Cell Populations
 *
 * Biology Background:
 * Tumors are not homogeneous masses but consist of multiple subpopulations
 * of cells with different characteristics. This intratumor heterogeneity
 * has profound implications for treatment response and resistance.
 *
 * Types of Heterogeneity:
 * 1. Genetic: Different clones with distinct mutations
 * 2. Phenotypic: Cells in different states (proliferative vs quiescent)
 * 3. Spatial: Core vs periphery, hypoxic vs normoxic regions
 * 4. Temporal: Cells at different cell cycle stages
 *
 * Mathematical Model:
 * Competitive Lotka-Volterra with treatment:
 *
 * dV1/dt = r1*V1*(1 - (V1 + α12*V2)/K1) - treatment1(t)*V1
 * dV2/dt = r2*V2*(1 - (V2 + α21*V1)/K2) - treatment2(t)*V2
 *
 * Where:
 * - V1, V2 = volumes of populations 1 and 2
 * - r1, r2 = intrinsic growth rates
 * - K1, K2 = carrying capacities
 * - α12 = competition coefficient (effect of V2 on V1)
 * - α21 = competition coefficient (effect of V1 on V2)
 * - treatment1, treatment2 = treatment effects on each population
 *
 * Competition Coefficients:
 * - α = 1: Equal competition (neutral coexistence)
 * - α > 1: Strong competition (competitive exclusion)
 * - α < 1: Weak competition (stable coexistence)
 *
 * Clinical Applications:
 * - Predicting treatment response with mixed populations
 * - Understanding clonal evolution during therapy
 * - Optimizing treatment to target multiple populations
 */

import type {
  TumorHeterogeneityConfig,
  TumorHeterogeneityOutput,
  VectorDerivativeFunction,
  TreatmentConfig,
  CellPopulationProperties,
} from '@/types/engine-types';

/**
 * Calculates the treatment effect for a population based on treatment type and sensitivity.
 *
 * @param t - Current time (days)
 * @param treatment - Treatment configuration
 * @param population - Population properties (sensitivity parameters)
 * @returns Kill rate for this population at time t
 */
function getTreatmentEffect(
  t: number,
  treatment: TreatmentConfig | undefined,
  population: CellPopulationProperties
): number {
  if (!treatment) return 0;

  switch (treatment.type) {
    case 'radiation': {
      // Check if radiation is being delivered today
      for (let i = 0; i < treatment.fractions; i++) {
        const treatmentDay = treatment.startDay + i * treatment.frequency;
        if (Math.abs(t - treatmentDay) < 0.5) {
          // Linear-quadratic survival converted to daily kill rate
          const dose = treatment.dosePerFraction;
          const survival = Math.exp(
            -population.radiationAlpha * dose -
              population.radiationBeta * dose * dose
          );
          return 1 - survival; // Kill fraction
        }
      }
      return 0;
    }

    case 'chemotherapy': {
      // Check if chemotherapy is being delivered
      for (let i = 0; i < treatment.cycles; i++) {
        const treatmentDay = treatment.startDay + i * treatment.frequency;
        // Drug effect persists for ~3 days
        if (t >= treatmentDay && t < treatmentDay + 3) {
          return (population.chemoSensitivity * treatment.dosage) / 3;
        }
      }
      return 0;
    }

    case 'immunotherapy': {
      // Continuous effect during treatment window
      const endDay = treatment.startDay + treatment.duration;
      if (t >= treatment.startDay && t <= endDay) {
        // Michaelis-Menten-like effect, scaled by sensitivity
        // For simplicity, use chemoSensitivity as general drug sensitivity
        return population.chemoSensitivity * 0.1; // Scaled effect
      }
      return 0;
    }

    default:
      return 0;
  }
}

/**
 * Creates the derivative function for the heterogeneous tumor model.
 *
 * @param pop1 - Population 1 properties
 * @param pop2 - Population 2 properties
 * @param alpha12 - Competition coefficient (V2 effect on V1)
 * @param alpha21 - Competition coefficient (V1 effect on V2)
 * @param treatment - Optional treatment configuration
 * @param currentTime - Reference for time calculation in treatment
 * @returns Vector derivative function
 */
function createHeterogeneityDerivative(
  pop1: CellPopulationProperties,
  pop2: CellPopulationProperties,
  alpha12: number,
  alpha21: number,
  treatment: TreatmentConfig | undefined,
  timeOffset: number
): VectorDerivativeFunction {
  return (t: number, y: number[]): number[] => {
    const V1 = y[0];
    const V2 = y[1];

    // Get treatment effects for each population
    const actualTime = t + timeOffset;
    const kill1 = getTreatmentEffect(actualTime, treatment, pop1);
    const kill2 = getTreatmentEffect(actualTime, treatment, pop2);

    // Effective populations seen by each other
    const effectiveV1 = V1 + alpha12 * V2;
    const effectiveV2 = V2 + alpha21 * V1;

    // Logistic growth with competition
    const growth1 = pop1.growthRate * V1 * (1 - effectiveV1 / pop1.carryingCapacity);
    const growth2 = pop2.growthRate * V2 * (1 - effectiveV2 / pop2.carryingCapacity);

    // Net change = growth - treatment kill
    const dV1dt = growth1 - kill1 * V1;
    const dV2dt = growth2 - kill2 * V2;

    return [dV1dt, dV2dt];
  };
}

/**
 * Simulates heterogeneous tumor growth with two cell populations.
 *
 * @param config - Tumor heterogeneity configuration
 * @returns Simulation output with both population trajectories
 *
 * @example
 * const config: TumorHeterogeneityConfig = {
 *   type: 'tumor-heterogeneity',
 *   population1: {
 *     name: 'Fast-growing/Sensitive',
 *     growthRate: 0.05,
 *     carryingCapacity: 5000,
 *     initialVolume: 0.8,
 *     radiationAlpha: 0.35,
 *     radiationBeta: 0.035,
 *     chemoSensitivity: 0.9
 *   },
 *   population2: {
 *     name: 'Slow-growing/Resistant',
 *     growthRate: 0.02,
 *     carryingCapacity: 3000,
 *     initialVolume: 0.2,
 *     radiationAlpha: 0.15,
 *     radiationBeta: 0.015,
 *     chemoSensitivity: 0.3
 *   },
 *   competitionCoeff12: 0.8,
 *   competitionCoeff21: 1.2,
 *   treatment: { type: 'radiation', ... },
 *   timeStep: 0.1,
 *   totalDays: 365
 * };
 * const result = simulateTumorHeterogeneity(config);
 */
export function simulateTumorHeterogeneity(
  config: TumorHeterogeneityConfig
): TumorHeterogeneityOutput {
  const {
    population1,
    population2,
    competitionCoeff12,
    competitionCoeff21,
    treatment,
    timeStep,
    totalDays,
  } = config;

  // Validate inputs
  if (population1.growthRate < 0 || population2.growthRate < 0) {
    throw new Error('Growth rates must be non-negative');
  }
  if (population1.initialVolume < 0 || population2.initialVolume < 0) {
    throw new Error('Initial volumes must be non-negative');
  }
  if (competitionCoeff12 < 0 || competitionCoeff21 < 0) {
    throw new Error('Competition coefficients must be non-negative');
  }

  const totalSteps = Math.ceil(totalDays / timeStep);
  const initialValues = [population1.initialVolume, population2.initialVolume];

  // Solve the system
  const results: { t: number; y: number[] }[] = [];
  let currentTime = 0;
  let currentState = [...initialValues];

  results.push({ t: currentTime, y: [...currentState] });

  // Integrate using RK4
  for (let step = 0; step < totalSteps; step++) {
    const derivative = createHeterogeneityDerivative(
      population1,
      population2,
      competitionCoeff12,
      competitionCoeff21,
      treatment,
      currentTime
    );

    // RK4 step
    const k1 = derivative(0, currentState);
    const k2 = derivative(
      timeStep / 2,
      currentState.map((y, i) => y + (timeStep * k1[i]) / 2)
    );
    const k3 = derivative(
      timeStep / 2,
      currentState.map((y, i) => y + (timeStep * k2[i]) / 2)
    );
    const k4 = derivative(
      timeStep,
      currentState.map((y, i) => y + timeStep * k3[i])
    );

    currentState = currentState.map((y, i) =>
      Math.max(0, y + (timeStep / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
    );

    currentTime += timeStep;
    results.push({ t: currentTime, y: [...currentState] });
  }

  // Calculate final metrics
  const finalState = results[results.length - 1].y;
  const finalVolume1 = finalState[0];
  const finalVolume2 = finalState[1];
  const finalTotal = finalVolume1 + finalVolume2;
  const finalComposition = finalTotal > 0 ? finalVolume1 / finalTotal : 0.5;

  return {
    data: results,
    population1,
    population2,
    finalVolume1,
    finalVolume2,
    finalTotalVolume: finalTotal,
    finalComposition,
  };
}

/**
 * Creates a standard heterogeneous tumor scenario.
 *
 * @param scenario - Pre-defined clinical scenario
 * @returns Configured heterogeneous tumor model
 */
export function createHeterogeneityScenario(
  scenario: 'sensitive-resistant' | 'fast-slow' | 'hypoxic-normoxic' | 'stem-differentiated'
): Omit<TumorHeterogeneityConfig, 'treatment' | 'timeStep' | 'totalDays'> {
  const scenarios: Record<
    typeof scenario,
    Omit<TumorHeterogeneityConfig, 'treatment' | 'timeStep' | 'totalDays'>
  > = {
    'sensitive-resistant': {
      type: 'tumor-heterogeneity',
      population1: {
        name: 'Treatment-Sensitive',
        growthRate: 0.05,
        carryingCapacity: 5000,
        initialVolume: 0.9,
        radiationAlpha: 0.4,
        radiationBeta: 0.04,
        chemoSensitivity: 0.9,
      },
      population2: {
        name: 'Treatment-Resistant',
        growthRate: 0.03,
        carryingCapacity: 3000,
        initialVolume: 0.1,
        radiationAlpha: 0.1,
        radiationBeta: 0.01,
        chemoSensitivity: 0.2,
      },
      competitionCoeff12: 0.8,
      competitionCoeff21: 1.0,
    },
    'fast-slow': {
      type: 'tumor-heterogeneity',
      population1: {
        name: 'Rapidly Proliferating',
        growthRate: 0.08,
        carryingCapacity: 4000,
        initialVolume: 0.7,
        radiationAlpha: 0.35,
        radiationBeta: 0.035,
        chemoSensitivity: 0.85,
      },
      population2: {
        name: 'Slowly Proliferating',
        growthRate: 0.015,
        carryingCapacity: 6000,
        initialVolume: 0.3,
        radiationAlpha: 0.2,
        radiationBeta: 0.02,
        chemoSensitivity: 0.4,
      },
      competitionCoeff12: 0.5,
      competitionCoeff21: 0.7,
    },
    'hypoxic-normoxic': {
      type: 'tumor-heterogeneity',
      population1: {
        name: 'Normoxic (Oxygenated)',
        growthRate: 0.04,
        carryingCapacity: 4000,
        initialVolume: 0.6,
        radiationAlpha: 0.35, // Normal radiation sensitivity
        radiationBeta: 0.035,
        chemoSensitivity: 0.8,
      },
      population2: {
        name: 'Hypoxic (Low Oxygen)',
        growthRate: 0.025, // Slower growth in hypoxia
        carryingCapacity: 4000,
        initialVolume: 0.4,
        radiationAlpha: 0.12, // ~3x more resistant (OER)
        radiationBeta: 0.012,
        chemoSensitivity: 0.5, // Poor drug delivery
      },
      competitionCoeff12: 1.0,
      competitionCoeff21: 1.0,
    },
    'stem-differentiated': {
      type: 'tumor-heterogeneity',
      population1: {
        name: 'Cancer Stem Cells',
        growthRate: 0.02, // Slow cycling
        carryingCapacity: 1000, // Small population
        initialVolume: 0.05,
        radiationAlpha: 0.15, // Highly resistant
        radiationBeta: 0.015,
        chemoSensitivity: 0.25,
      },
      population2: {
        name: 'Differentiated Tumor Cells',
        growthRate: 0.06, // Fast growing
        carryingCapacity: 9000,
        initialVolume: 0.95,
        radiationAlpha: 0.4, // Sensitive
        radiationBeta: 0.04,
        chemoSensitivity: 0.9,
      },
      competitionCoeff12: 0.1, // Stem cells barely affected by bulk
      competitionCoeff21: 2.0, // Bulk limited by stem cell niche
    },
  };

  return scenarios[scenario];
}

/**
 * Calculates heterogeneity metrics for a tumor population.
 *
 * @param output - Simulation output
 * @returns Heterogeneity metrics
 */
export function calculateHeterogeneityMetrics(
  output: TumorHeterogeneityOutput
): {
  shannonIndex: number;
  simpsonIndex: number;
  compositionTrajectory: { t: number; fraction1: number }[];
} {
  // Shannon diversity index: -Σ(pi * ln(pi))
  // Simpson index: 1 - Σ(pi²)
  // where pi is the fraction of population i

  const compositionTrajectory: { t: number; fraction1: number }[] = [];

  let shannonSum = 0;
  let simpsonSum = 0;

  // Calculate at final time point
  const finalTotal = output.finalVolume1 + output.finalVolume2;
  if (finalTotal > 0) {
    const p1 = output.finalVolume1 / finalTotal;
    const p2 = output.finalVolume2 / finalTotal;

    // Shannon index
    if (p1 > 0) shannonSum -= p1 * Math.log(p1);
    if (p2 > 0) shannonSum -= p2 * Math.log(p2);

    // Simpson index
    simpsonSum = 1 - (p1 * p1 + p2 * p2);
  }

  // Build composition trajectory
  for (const point of output.data) {
    const total = point.y[0] + point.y[1];
    if (total > 0) {
      compositionTrajectory.push({
        t: point.t,
        fraction1: point.y[0] / total,
      });
    }
  }

  return {
    shannonIndex: shannonSum,
    simpsonIndex: simpsonSum,
    compositionTrajectory,
  };
}
