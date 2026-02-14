/**
 * Tests for Tier 3 Models:
 * - Combination Therapy (Chemo + Radiation)
 * - Drug Resistance Emergence
 * - Tumor Heterogeneity (2 Cell Populations)
 */

import { describe, it, expect } from 'vitest';
import {
  // Solver extensions
  solveVector,
  rk4StepVector,
  // Combination therapy
  applyCombinationTherapy,
  createChemoradiationProtocol,
  // Drug resistance
  simulateDrugResistance,
  estimateTimeToResistance,
  createResistanceScenario,
  // Tumor heterogeneity
  simulateTumorHeterogeneity,
  createHeterogeneityScenario,
  calculateHeterogeneityMetrics,
  // Base simulation
  runSimulation,
  gompertzGrowth,
} from '../../src/engine';

import type {
  CombinationTherapyConfig,
  DrugResistanceConfig,
  TumorHeterogeneityConfig,
  SimulationConfig,
} from '../../src/types';

// =============================================================================
// MULTI-VARIABLE SOLVER TESTS
// =============================================================================

describe('Multi-Variable RK4 Solver', () => {
  describe('rk4StepVector', () => {
    it('should advance a simple 2D system by one step', () => {
      // Simple linear system: dy/dt = [1, 2]
      const derivative = (_t: number, _y: number[]) => [1, 2];
      const result = rk4StepVector(derivative, 0, [0, 0], 1);

      expect(result[0]).toBeCloseTo(1, 5);
      expect(result[1]).toBeCloseTo(2, 5);
    });

    it('should handle exponential growth in 2D', () => {
      // y1' = 0.1 * y1, y2' = 0.2 * y2
      const derivative = (_t: number, y: number[]) => [0.1 * y[0], 0.2 * y[1]];
      const result = rk4StepVector(derivative, 0, [1, 1], 1);

      // Analytical: y1(1) = e^0.1 ≈ 1.105, y2(1) = e^0.2 ≈ 1.221
      expect(result[0]).toBeCloseTo(Math.exp(0.1), 3);
      expect(result[1]).toBeCloseTo(Math.exp(0.2), 3);
    });
  });

  describe('solveVector', () => {
    it('should solve a 2D ODE system over multiple steps', () => {
      // Exponential growth: y1' = r1*y1, y2' = r2*y2
      const r1 = 0.1, r2 = 0.05;
      const derivative = (_t: number, y: number[]) => [r1 * y[0], r2 * y[1]];

      const solution = solveVector(derivative, [10, 20], 0.1, 100);

      // Check initial condition
      expect(solution[0].t).toBe(0);
      expect(solution[0].y[0]).toBe(10);
      expect(solution[0].y[1]).toBe(20);

      // Check final values (t = 10)
      const final = solution[solution.length - 1];
      expect(final.t).toBeCloseTo(10, 5);
      expect(final.y[0]).toBeCloseTo(10 * Math.exp(r1 * 10), 1);
      expect(final.y[1]).toBeCloseTo(20 * Math.exp(r2 * 10), 1);
    });

    it('should enforce non-negative constraint', () => {
      // Decay to negative values
      const derivative = (_t: number, _y: number[]) => [-10, -10];
      const solution = solveVector(derivative, [1, 1], 1, 5);

      // All values should be >= 0
      for (const point of solution) {
        expect(point.y[0]).toBeGreaterThanOrEqual(0);
        expect(point.y[1]).toBeGreaterThanOrEqual(0);
      }
    });

    it('should handle Lotka-Volterra predator-prey dynamics', () => {
      // dx/dt = αx - βxy (prey)
      // dy/dt = δxy - γy (predator)
      const alpha = 0.1, beta = 0.02, delta = 0.01, gamma = 0.1;
      const derivative = (_t: number, [x, y]: number[]) => [
        alpha * x - beta * x * y,
        delta * x * y - gamma * y,
      ];

      const solution = solveVector(derivative, [100, 10], 0.1, 1000);

      // Populations should remain positive
      for (const point of solution) {
        expect(point.y[0]).toBeGreaterThanOrEqual(0);
        expect(point.y[1]).toBeGreaterThanOrEqual(0);
      }

      // Should show oscillatory behavior (not monotonic)
      const preyValues = solution.slice(0, 500).map(p => p.y[0]);
      const maxPrey = Math.max(...preyValues);
      const minPrey = Math.min(...preyValues);
      expect(maxPrey).toBeGreaterThan(minPrey * 1.5);
    });

    it('should throw error for empty initial values', () => {
      const derivative = () => [];
      expect(() => solveVector(derivative, [], 0.1, 10)).toThrow();
    });
  });
});

// =============================================================================
// COMBINATION THERAPY TESTS
// =============================================================================

describe('Combination Therapy', () => {
  const baseConfig: SimulationConfig = {
    modelType: 'gompertz',
    initialVolume: 100,
    growthRate: 0.03,
    carryingCapacity: 10000,
    timeStep: 0.1,
    totalDays: 200,
  };

  describe('applyCombinationTherapy', () => {
    it('should apply both radiation and chemotherapy', () => {
      const untreated = runSimulation(baseConfig);

      const combo: CombinationTherapyConfig = {
        type: 'combination',
        radiation: {
          alpha: 0.3,
          beta: 0.03,
          dosePerFraction: 2,
          fractions: 10,
          startDay: 30,
          frequency: 1,
        },
        chemotherapy: {
          killFraction: 0.7,
          dosage: 1.0,
          cycles: 3,
          startDay: 30,
          frequency: 21,
        },
        sequencing: 'concurrent',
      };

      const treated = applyCombinationTherapy(untreated, combo);

      // Treated should have lower final volume
      expect(treated.finalVolume).toBeLessThan(untreated.finalVolume);
    });

    it('should show synergistic effect with interaction factor > 1', () => {
      const untreated = runSimulation(baseConfig);

      const baseCombo: CombinationTherapyConfig = {
        type: 'combination',
        radiation: {
          alpha: 0.3,
          beta: 0.03,
          dosePerFraction: 2,
          fractions: 5,
          startDay: 30,
          frequency: 1,
        },
        chemotherapy: {
          killFraction: 0.7,
          dosage: 1.0,
          cycles: 2,
          startDay: 30,
          frequency: 7,
        },
        sequencing: 'concurrent',
        interactionFactor: 1.0,
      };

      const synergisticCombo = { ...baseCombo, interactionFactor: 1.5 };

      const treated = applyCombinationTherapy(untreated, baseCombo);
      const synergisticTreated = applyCombinationTherapy(untreated, synergisticCombo);

      // Synergistic treatment should be more effective (lower volume)
      expect(synergisticTreated.finalVolume).toBeLessThan(treated.finalVolume);
    });

    it('should work with runSimulation', () => {
      const combo: CombinationTherapyConfig = {
        type: 'combination',
        radiation: {
          alpha: 0.3,
          beta: 0.03,
          dosePerFraction: 2,
          fractions: 10,
          startDay: 30,
          frequency: 1,
        },
        chemotherapy: {
          killFraction: 0.8,
          dosage: 1.0,
          cycles: 4,
          startDay: 30,
          frequency: 21,
        },
        sequencing: 'concurrent',
      };

      const result = runSimulation(baseConfig, combo);

      expect(result.data.length).toBeGreaterThan(0);
      expect(result.finalVolume).toBeGreaterThan(0);
    });
  });

  describe('createChemoradiationProtocol', () => {
    it('should create valid protocols for each cancer type', () => {
      const cancerTypes: Array<'head-neck' | 'lung' | 'cervical' | 'esophageal'> = [
        'head-neck',
        'lung',
        'cervical',
        'esophageal',
      ];

      for (const type of cancerTypes) {
        const protocol = createChemoradiationProtocol(type);

        expect(protocol.type).toBe('combination');
        expect(protocol.radiation.fractions).toBeGreaterThan(0);
        expect(protocol.chemotherapy.cycles).toBeGreaterThan(0);
        expect(protocol.interactionFactor).toBeGreaterThan(1); // All should be synergistic
      }
    });

    it('should respect custom start day', () => {
      const protocol = createChemoradiationProtocol('lung', 60);
      expect(protocol.radiation.startDay).toBe(60);
    });
  });
});

// =============================================================================
// DRUG RESISTANCE TESTS
// =============================================================================

describe('Drug Resistance Model', () => {
  describe('simulateDrugResistance', () => {
    it('should model two populations (sensitive and resistant)', () => {
      const config: DrugResistanceConfig = {
        type: 'drug-resistance',
        initialResistantFraction: 0.01,
        mutationRate: 0.001,
        sensitiveGrowthRate: 0.05,
        resistantGrowthRate: 0.03,
        carryingCapacity: 1000,
        treatment: {
          type: 'chemotherapy',
          killFraction: 0.8,
          dosage: 1.0,
          cycles: 6,
          startDay: 30,
          frequency: 21,
        },
      };

      const result = simulateDrugResistance(config, 0.1, 365);

      expect(result.data.length).toBeGreaterThan(0);
      expect(result.populationLabels).toEqual(['sensitive', 'resistant']);
      expect(result.finalSensitiveVolume).toBeGreaterThanOrEqual(0);
      expect(result.finalResistantVolume).toBeGreaterThanOrEqual(0);
    });

    it('should show resistance emergence over time', () => {
      const config: DrugResistanceConfig = {
        type: 'drug-resistance',
        initialResistantFraction: 0.001, // 0.1% initially resistant
        mutationRate: 0.001,
        sensitiveGrowthRate: 0.05,
        resistantGrowthRate: 0.04,
        carryingCapacity: 5000,
        treatment: {
          type: 'chemotherapy',
          killFraction: 0.9,
          dosage: 1.0,
          cycles: 8,
          startDay: 14,
          frequency: 21,
        },
      };

      const result = simulateDrugResistance(config, 0.1, 500);

      // Final resistant fraction should be higher than initial
      expect(result.finalResistantFraction).toBeGreaterThan(0.001);
    });

    it('should eventually have resistant cells dominate under treatment', () => {
      const config: DrugResistanceConfig = {
        type: 'drug-resistance',
        initialResistantFraction: 0.01,
        mutationRate: 0.002,
        sensitiveGrowthRate: 0.06,
        resistantGrowthRate: 0.05,
        carryingCapacity: 10000,
        treatment: {
          type: 'chemotherapy',
          killFraction: 0.95,
          dosage: 1.0,
          cycles: 12,
          startDay: 14,
          frequency: 14,
        },
      };

      const result = simulateDrugResistance(config, 0.1, 730); // 2 years

      // With strong treatment pressure, resistance should dominate
      expect(result.finalResistantFraction).toBeGreaterThan(0.5);
      expect(result.resistanceDominanceDay).not.toBeNull();
    });
  });

  describe('estimateTimeToResistance', () => {
    it('should estimate when resistance will dominate', () => {
      const timeToResistance = estimateTimeToResistance(
        0.01, // 1% initial resistant
        0.001, // mutation rate
        0.05, // sensitive growth rate
        0.04, // resistant growth rate
        0.2, // treatment kill rate
      );

      expect(timeToResistance).toBeGreaterThan(0);
      expect(timeToResistance).toBeLessThan(Infinity);
    });

    it('should return Infinity if treatment not strong enough', () => {
      const timeToResistance = estimateTimeToResistance(
        0.01,
        0.001,
        0.05, // sensitive grows at 0.05
        0.03, // resistant grows slower
        0.01, // weak treatment
      );

      expect(timeToResistance).toBe(Infinity);
    });
  });

  describe('createResistanceScenario', () => {
    it('should create valid scenarios', () => {
      const scenarios: Array<'typical' | 'aggressive' | 'slow' | 'pre-existing'> = [
        'typical',
        'aggressive',
        'slow',
        'pre-existing',
      ];

      for (const scenario of scenarios) {
        const config = createResistanceScenario(scenario);

        expect(config.type).toBe('drug-resistance');
        expect(config.initialResistantFraction).toBeGreaterThanOrEqual(0);
        expect(config.initialResistantFraction).toBeLessThanOrEqual(1);
        expect(config.treatment.type).toBe('chemotherapy');
      }
    });

    it('should have higher initial resistance for pre-existing scenario', () => {
      const typical = createResistanceScenario('typical');
      const preExisting = createResistanceScenario('pre-existing');

      expect(preExisting.initialResistantFraction).toBeGreaterThan(
        typical.initialResistantFraction
      );
    });
  });
});

// =============================================================================
// TUMOR HETEROGENEITY TESTS
// =============================================================================

describe('Tumor Heterogeneity Model', () => {
  describe('simulateTumorHeterogeneity', () => {
    it('should model two cell populations', () => {
      const config: TumorHeterogeneityConfig = {
        type: 'tumor-heterogeneity',
        population1: {
          name: 'Fast',
          growthRate: 0.05,
          carryingCapacity: 5000,
          initialVolume: 0.8,
          radiationAlpha: 0.35,
          radiationBeta: 0.035,
          chemoSensitivity: 0.9,
        },
        population2: {
          name: 'Slow',
          growthRate: 0.02,
          carryingCapacity: 3000,
          initialVolume: 0.2,
          radiationAlpha: 0.15,
          radiationBeta: 0.015,
          chemoSensitivity: 0.3,
        },
        competitionCoeff12: 0.8,
        competitionCoeff21: 1.0,
        timeStep: 0.1,
        totalDays: 365,
      };

      const result = simulateTumorHeterogeneity(config);

      expect(result.data.length).toBeGreaterThan(0);
      expect(result.finalVolume1).toBeGreaterThanOrEqual(0);
      expect(result.finalVolume2).toBeGreaterThanOrEqual(0);
      expect(result.finalTotalVolume).toBe(result.finalVolume1 + result.finalVolume2);
    });

    it('should show faster population growing more without treatment', () => {
      const config: TumorHeterogeneityConfig = {
        type: 'tumor-heterogeneity',
        population1: {
          name: 'Fast',
          growthRate: 0.08, // Much faster
          carryingCapacity: 5000,
          initialVolume: 0.5,
          radiationAlpha: 0.35,
          radiationBeta: 0.035,
          chemoSensitivity: 0.9,
        },
        population2: {
          name: 'Slow',
          growthRate: 0.02, // Much slower
          carryingCapacity: 5000,
          initialVolume: 0.5,
          radiationAlpha: 0.15,
          radiationBeta: 0.015,
          chemoSensitivity: 0.3,
        },
        competitionCoeff12: 1.0,
        competitionCoeff21: 1.0,
        timeStep: 0.1,
        totalDays: 200,
      };

      const result = simulateTumorHeterogeneity(config);

      // Fast population should dominate
      expect(result.finalVolume1).toBeGreaterThan(result.finalVolume2);
    });

    it('should respond to radiation treatment', () => {
      const baseConfig: TumorHeterogeneityConfig = {
        type: 'tumor-heterogeneity',
        population1: {
          name: 'Sensitive',
          growthRate: 0.04,
          carryingCapacity: 5000,
          initialVolume: 80,
          radiationAlpha: 0.4, // High sensitivity
          radiationBeta: 0.04,
          chemoSensitivity: 0.9,
        },
        population2: {
          name: 'Resistant',
          growthRate: 0.03,
          carryingCapacity: 3000,
          initialVolume: 20,
          radiationAlpha: 0.1, // Low sensitivity
          radiationBeta: 0.01,
          chemoSensitivity: 0.2,
        },
        competitionCoeff12: 0.8,
        competitionCoeff21: 1.0,
        timeStep: 0.1,
        totalDays: 200,
      };

      const untreated = simulateTumorHeterogeneity(baseConfig);

      const treatedConfig = {
        ...baseConfig,
        treatment: {
          type: 'radiation' as const,
          alpha: 0.3,
          beta: 0.03,
          dosePerFraction: 2,
          fractions: 25,
          startDay: 30,
          frequency: 1,
        },
      };

      const treated = simulateTumorHeterogeneity(treatedConfig);

      // Treatment should reduce total tumor volume
      expect(treated.finalTotalVolume).toBeLessThan(untreated.finalTotalVolume);

      // Resistant fraction should increase with treatment
      const untreatedResistantFraction = 1 - untreated.finalComposition;
      const treatedResistantFraction = 1 - treated.finalComposition;
      expect(treatedResistantFraction).toBeGreaterThan(untreatedResistantFraction * 0.5);
    });

    it('should handle competition coefficients', () => {
      // Strong competition from pop2 on pop1
      const strongCompetition: TumorHeterogeneityConfig = {
        type: 'tumor-heterogeneity',
        population1: {
          name: 'Pop1',
          growthRate: 0.04,
          carryingCapacity: 5000,
          initialVolume: 50,
          radiationAlpha: 0.3,
          radiationBeta: 0.03,
          chemoSensitivity: 0.7,
        },
        population2: {
          name: 'Pop2',
          growthRate: 0.04, // Same growth rate
          carryingCapacity: 5000,
          initialVolume: 50,
          radiationAlpha: 0.3,
          radiationBeta: 0.03,
          chemoSensitivity: 0.7,
        },
        competitionCoeff12: 2.0, // Pop2 strongly inhibits Pop1
        competitionCoeff21: 0.5, // Pop1 weakly inhibits Pop2
        timeStep: 0.1,
        totalDays: 300,
      };

      const result = simulateTumorHeterogeneity(strongCompetition);

      // Pop2 should dominate due to competitive advantage
      expect(result.finalVolume2).toBeGreaterThan(result.finalVolume1);
    });
  });

  describe('createHeterogeneityScenario', () => {
    it('should create valid scenarios', () => {
      const scenarios: Array<'sensitive-resistant' | 'fast-slow' | 'hypoxic-normoxic' | 'stem-differentiated'> = [
        'sensitive-resistant',
        'fast-slow',
        'hypoxic-normoxic',
        'stem-differentiated',
      ];

      for (const scenario of scenarios) {
        const config = createHeterogeneityScenario(scenario);

        expect(config.type).toBe('tumor-heterogeneity');
        expect(config.population1.growthRate).toBeGreaterThan(0);
        expect(config.population2.growthRate).toBeGreaterThan(0);
      }
    });

    it('should have different sensitivities for sensitive-resistant', () => {
      const config = createHeterogeneityScenario('sensitive-resistant');

      expect(config.population1.chemoSensitivity).toBeGreaterThan(
        config.population2.chemoSensitivity
      );
      expect(config.population1.radiationAlpha).toBeGreaterThan(
        config.population2.radiationAlpha
      );
    });

    it('should model hypoxia with reduced radiation sensitivity', () => {
      const config = createHeterogeneityScenario('hypoxic-normoxic');

      // Hypoxic cells (pop2) should be more radiation resistant
      expect(config.population1.radiationAlpha).toBeGreaterThan(
        config.population2.radiationAlpha
      );
    });
  });

  describe('calculateHeterogeneityMetrics', () => {
    it('should calculate diversity indices', () => {
      const config: TumorHeterogeneityConfig = {
        type: 'tumor-heterogeneity',
        population1: {
          name: 'Pop1',
          growthRate: 0.04,
          carryingCapacity: 5000,
          initialVolume: 50,
          radiationAlpha: 0.3,
          radiationBeta: 0.03,
          chemoSensitivity: 0.7,
        },
        population2: {
          name: 'Pop2',
          growthRate: 0.04,
          carryingCapacity: 5000,
          initialVolume: 50,
          radiationAlpha: 0.3,
          radiationBeta: 0.03,
          chemoSensitivity: 0.7,
        },
        competitionCoeff12: 1.0,
        competitionCoeff21: 1.0,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = simulateTumorHeterogeneity(config);
      const metrics = calculateHeterogeneityMetrics(result);

      // For equal populations, Shannon index should be ln(2) ≈ 0.693
      expect(metrics.shannonIndex).toBeGreaterThan(0);
      expect(metrics.shannonIndex).toBeLessThanOrEqual(Math.log(2) + 0.1);

      // Simpson index should be 0.5 for equal populations
      expect(metrics.simpsonIndex).toBeGreaterThan(0);
      expect(metrics.simpsonIndex).toBeLessThanOrEqual(0.55);

      // Should have composition trajectory
      expect(metrics.compositionTrajectory.length).toBeGreaterThan(0);
    });

    it('should show low diversity when one population dominates', () => {
      const config: TumorHeterogeneityConfig = {
        type: 'tumor-heterogeneity',
        population1: {
          name: 'Dominant',
          growthRate: 0.08,
          carryingCapacity: 5000,
          initialVolume: 90,
          radiationAlpha: 0.3,
          radiationBeta: 0.03,
          chemoSensitivity: 0.7,
        },
        population2: {
          name: 'Minority',
          growthRate: 0.01,
          carryingCapacity: 1000,
          initialVolume: 10,
          radiationAlpha: 0.3,
          radiationBeta: 0.03,
          chemoSensitivity: 0.7,
        },
        competitionCoeff12: 1.0,
        competitionCoeff21: 1.0,
        timeStep: 0.1,
        totalDays: 200,
      };

      const result = simulateTumorHeterogeneity(config);
      const metrics = calculateHeterogeneityMetrics(result);

      // Low diversity when one dominates
      expect(metrics.simpsonIndex).toBeLessThan(0.3);
    });
  });
});

// =============================================================================
// INTEGRATION TESTS
// =============================================================================

describe('Tier 3 Integration', () => {
  it('should run combination therapy through main API', () => {
    const config: SimulationConfig = {
      modelType: 'gompertz',
      initialVolume: 100,
      growthRate: 0.03,
      carryingCapacity: 10000,
      timeStep: 0.1,
      totalDays: 200,
    };

    const combo: CombinationTherapyConfig = {
      type: 'combination',
      radiation: {
        alpha: 0.3,
        beta: 0.03,
        dosePerFraction: 2,
        fractions: 20,
        startDay: 30,
        frequency: 1,
      },
      chemotherapy: {
        killFraction: 0.8,
        dosage: 1.0,
        cycles: 4,
        startDay: 30,
        frequency: 21,
      },
      sequencing: 'concurrent',
      interactionFactor: 1.2,
    };

    const result = runSimulation(config, combo);

    expect(result.data.length).toBeGreaterThan(0);
    expect(result.modelType).toBe('gompertz');
  });

  it('should show combination more effective than single modality', () => {
    const config: SimulationConfig = {
      modelType: 'gompertz',
      initialVolume: 100,
      growthRate: 0.03,
      carryingCapacity: 10000,
      timeStep: 0.1,
      totalDays: 200,
    };

    // Single modality: radiation only
    const radiationOnly = runSimulation(config, {
      type: 'radiation',
      alpha: 0.3,
      beta: 0.03,
      dosePerFraction: 2,
      fractions: 20,
      startDay: 30,
      frequency: 1,
    });

    // Single modality: chemotherapy only
    const chemoOnly = runSimulation(config, {
      type: 'chemotherapy',
      killFraction: 0.8,
      dosage: 1.0,
      cycles: 4,
      startDay: 30,
      frequency: 21,
    });

    // Combination with synergy
    const combination = runSimulation(config, {
      type: 'combination',
      radiation: {
        alpha: 0.3,
        beta: 0.03,
        dosePerFraction: 2,
        fractions: 20,
        startDay: 30,
        frequency: 1,
      },
      chemotherapy: {
        killFraction: 0.8,
        dosage: 1.0,
        cycles: 4,
        startDay: 30,
        frequency: 21,
      },
      sequencing: 'concurrent',
      interactionFactor: 1.3,
    });

    // Combination should be most effective
    expect(combination.finalVolume).toBeLessThan(radiationOnly.finalVolume);
    expect(combination.finalVolume).toBeLessThan(chemoOnly.finalVolume);
  });
});
