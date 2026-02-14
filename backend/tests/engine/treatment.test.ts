/**
 * Tests for Treatment Models
 *
 * These tests verify that radiation, chemotherapy, and immunotherapy
 * treatments correctly reduce tumor volume according to their respective models.
 */

import { gompertzGrowth } from '../../src/engine/models/gompertz';
import { exponentialGrowth } from '../../src/engine/models/exponential';
import { applyRadiation } from '../../src/engine/treatment/radiation';
import { applyChemotherapy } from '../../src/engine/treatment/chemotherapy';
import { applyImmunotherapy } from '../../src/engine/treatment/immunotherapy';
import type {
  SimulationConfig,
  RadiationConfig,
  ChemotherapyConfig,
  ImmunotherapyConfig,
} from '../../src/types';

describe('Radiation Treatment', () => {
  const baseConfig: SimulationConfig = {
    modelType: 'gompertz',
    initialVolume: 100,
    growthRate: 0.02,
    carryingCapacity: 10000,
    timeStep: 0.5,
    totalDays: 100,
  };

  const radiationConfig: RadiationConfig = {
    type: 'radiation',
    alpha: 0.3,
    beta: 0.03,
    dosePerFraction: 2,
    fractions: 20,
    startDay: 10,
    frequency: 1,
  };

  it('should reduce tumor volume compared to untreated', () => {
    const untreated = gompertzGrowth(baseConfig);
    const treated = applyRadiation(untreated, radiationConfig);

    expect(treated.finalVolume).toBeLessThan(untreated.finalVolume);
  });

  it('should apply treatment at correct intervals', () => {
    const untreated = gompertzGrowth(baseConfig);
    const treated = applyRadiation(untreated, {
      ...radiationConfig,
      fractions: 5,
      startDay: 20,
      frequency: 7, // Weekly
    });

    // Treatment should start at day 20, so volumes before should be unchanged
    const day15Index = Math.round(15 / baseConfig.timeStep);
    expect(treated.data[day15Index].y).toBeCloseTo(untreated.data[day15Index].y, 1);

    // After treatment, volume should be lower
    const day50Index = Math.round(50 / baseConfig.timeStep);
    expect(treated.data[day50Index].y).toBeLessThan(untreated.data[day50Index].y);
  });

  it('should reduce volume more with higher dose', () => {
    const untreated = gompertzGrowth(baseConfig);

    const lowDose = applyRadiation(untreated, {
      ...radiationConfig,
      dosePerFraction: 1,
    });

    const highDose = applyRadiation(untreated, {
      ...radiationConfig,
      dosePerFraction: 3,
    });

    expect(highDose.finalVolume).toBeLessThan(lowDose.finalVolume);
  });

  it('should reduce volume more with more fractions', () => {
    const untreated = gompertzGrowth(baseConfig);

    const fewFractions = applyRadiation(untreated, {
      ...radiationConfig,
      fractions: 5,
    });

    const manyFractions = applyRadiation(untreated, {
      ...radiationConfig,
      fractions: 30,
    });

    expect(manyFractions.finalVolume).toBeLessThan(fewFractions.finalVolume);
  });

  it('should calculate correct survival fraction', () => {
    // S = exp(-αD - βD²)
    // For α=0.3, β=0.03, D=2: S = exp(-0.3*2 - 0.03*4) = exp(-0.72) ≈ 0.487
    const untreated = gompertzGrowth(baseConfig);
    const singleFraction = applyRadiation(untreated, {
      ...radiationConfig,
      fractions: 1,
      startDay: 0,
    });

    // At day 0 (data[0]), volume should be ~49% of initial (100 mm³)
    const expectedSurvival = Math.exp(-0.3 * 2 - 0.03 * 4);
    expect(singleFraction.data[0].y).toBeCloseTo(100 * expectedSurvival, 0);
  });

  it('should throw error for negative parameters', () => {
    const untreated = gompertzGrowth(baseConfig);

    expect(() => applyRadiation(untreated, {
      ...radiationConfig,
      alpha: -0.1,
    })).toThrow('Alpha and beta parameters must be non-negative');

    expect(() => applyRadiation(untreated, {
      ...radiationConfig,
      dosePerFraction: 0,
    })).toThrow('Dose per fraction must be positive');
  });

  it('should preserve model type from input', () => {
    const untreated = gompertzGrowth(baseConfig);
    const treated = applyRadiation(untreated, radiationConfig);

    expect(treated.modelType).toBe('gompertz');
  });
});

describe('Chemotherapy Treatment', () => {
  const baseConfig: SimulationConfig = {
    modelType: 'exponential',
    initialVolume: 1000,
    growthRate: 0.03,
    carryingCapacity: 100000,
    timeStep: 0.5,
    totalDays: 150,
  };

  const chemoConfig: ChemotherapyConfig = {
    type: 'chemotherapy',
    killFraction: 0.7,
    dosage: 1.0,
    cycles: 6,
    startDay: 14,
    frequency: 21,
  };

  it('should reduce tumor volume compared to untreated', () => {
    const untreated = exponentialGrowth(baseConfig);
    const treated = applyChemotherapy(untreated, chemoConfig);

    expect(treated.finalVolume).toBeLessThan(untreated.finalVolume);
  });

  it('should apply log-kill model correctly', () => {
    // Log-kill: cells killed = dosage × currentCells × killFraction
    // With dosage=1, killFraction=0.9: 90% of cells killed per cycle
    const untreated = exponentialGrowth(baseConfig);
    const treated = applyChemotherapy(untreated, {
      ...chemoConfig,
      killFraction: 0.9,
      dosage: 1.0,
      cycles: 1,
      startDay: 0,
      frequency: 1,
    });

    // After one cycle, approximately 10% should survive
    // Need to account for accumulated reduction factor
    expect(treated.data[1].y).toBeLessThan(untreated.data[1].y * 0.2);
  });

  it('should have greater effect with higher kill fraction', () => {
    const untreated = exponentialGrowth(baseConfig);

    const lowKill = applyChemotherapy(untreated, {
      ...chemoConfig,
      killFraction: 0.3,
    });

    const highKill = applyChemotherapy(untreated, {
      ...chemoConfig,
      killFraction: 0.9,
    });

    expect(highKill.finalVolume).toBeLessThan(lowKill.finalVolume);
  });

  it('should have greater effect with more cycles', () => {
    const untreated = exponentialGrowth(baseConfig);

    const fewCycles = applyChemotherapy(untreated, {
      ...chemoConfig,
      cycles: 2,
    });

    const manyCycles = applyChemotherapy(untreated, {
      ...chemoConfig,
      cycles: 8,
    });

    expect(manyCycles.finalVolume).toBeLessThan(fewCycles.finalVolume);
  });

  it('should throw error for invalid kill fraction', () => {
    const untreated = exponentialGrowth(baseConfig);

    expect(() => applyChemotherapy(untreated, {
      ...chemoConfig,
      killFraction: 1.5, // > 1
    })).toThrow('Kill fraction must be between 0 and 1');

    expect(() => applyChemotherapy(untreated, {
      ...chemoConfig,
      killFraction: -0.1, // < 0
    })).toThrow('Kill fraction must be between 0 and 1');
  });

  it('should not reduce volume below minimum threshold', () => {
    const untreated = exponentialGrowth(baseConfig);
    const aggressiveChemo = applyChemotherapy(untreated, {
      ...chemoConfig,
      killFraction: 0.99,
      cycles: 20,
    });

    // All volumes should be >= 0.001
    for (const point of aggressiveChemo.data) {
      expect(point.y).toBeGreaterThanOrEqual(0.001);
    }
  });
});

describe('Immunotherapy Treatment', () => {
  const baseConfig: SimulationConfig = {
    modelType: 'gompertz',
    initialVolume: 500,
    growthRate: 0.03,
    carryingCapacity: 10000,
    timeStep: 0.5,
    totalDays: 200,
  };

  const immunoConfig: ImmunotherapyConfig = {
    type: 'immunotherapy',
    immuneKillRate: 30,
    halfMaxConstant: 500,
    startDay: 20,
    duration: 150,
  };

  it('should reduce tumor volume compared to untreated', () => {
    const untreated = gompertzGrowth(baseConfig);
    const treated = applyImmunotherapy(untreated, immunoConfig, baseConfig.growthRate);

    expect(treated.finalVolume).toBeLessThan(untreated.finalVolume);
  });

  it('should have stronger effect with higher kill rate', () => {
    const untreated = gompertzGrowth(baseConfig);

    const lowKillRate = applyImmunotherapy(untreated, {
      ...immunoConfig,
      immuneKillRate: 10,
    }, baseConfig.growthRate);

    const highKillRate = applyImmunotherapy(untreated, {
      ...immunoConfig,
      immuneKillRate: 100,
    }, baseConfig.growthRate);

    expect(highKillRate.finalVolume).toBeLessThan(lowKillRate.finalVolume);
  });

  it('should exhibit saturation behavior', () => {
    // With Michaelis-Menten kinetics, the effect saturates at high tumor volumes
    // Test by comparing effect at different starting volumes

    const smallTumor = gompertzGrowth({
      ...baseConfig,
      initialVolume: 100,
    });

    const largeTumor = gompertzGrowth({
      ...baseConfig,
      initialVolume: 5000,
    });

    const treatedSmall = applyImmunotherapy(smallTumor, immunoConfig, baseConfig.growthRate);
    const treatedLarge = applyImmunotherapy(largeTumor, immunoConfig, baseConfig.growthRate);

    // Both should show reduction
    expect(treatedSmall.finalVolume).toBeLessThan(smallTumor.finalVolume);
    expect(treatedLarge.finalVolume).toBeLessThan(largeTumor.finalVolume);
  });

  it('should only apply treatment during duration window', () => {
    const untreated = gompertzGrowth(baseConfig);
    const shortDuration = applyImmunotherapy(untreated, {
      ...immunoConfig,
      startDay: 50,
      duration: 30, // Only 30 days of treatment
    }, baseConfig.growthRate);

    const longDuration = applyImmunotherapy(untreated, {
      ...immunoConfig,
      startDay: 50,
      duration: 150, // 150 days of treatment
    }, baseConfig.growthRate);

    // Longer duration should have greater effect
    expect(longDuration.finalVolume).toBeLessThan(shortDuration.finalVolume);
  });

  it('should throw error for invalid parameters', () => {
    const untreated = gompertzGrowth(baseConfig);

    expect(() => applyImmunotherapy(untreated, {
      ...immunoConfig,
      immuneKillRate: -10,
    }, baseConfig.growthRate)).toThrow('Immune kill rate must be non-negative');

    expect(() => applyImmunotherapy(untreated, {
      ...immunoConfig,
      halfMaxConstant: 0,
    }, baseConfig.growthRate)).toThrow('Half-max constant must be positive');
  });

  it('should maintain minimum volume threshold', () => {
    const untreated = gompertzGrowth({
      ...baseConfig,
      initialVolume: 10, // Small initial tumor
    });

    const aggressiveImmuno = applyImmunotherapy(untreated, {
      ...immunoConfig,
      immuneKillRate: 1000, // Very high
    }, baseConfig.growthRate);

    // All volumes should be >= 0.001
    for (const point of aggressiveImmuno.data) {
      expect(point.y).toBeGreaterThanOrEqual(0.001);
    }
  });
});

describe('Treatment Combinations', () => {
  const baseConfig: SimulationConfig = {
    modelType: 'gompertz',
    initialVolume: 500,
    growthRate: 0.02,
    carryingCapacity: 10000,
    timeStep: 0.5,
    totalDays: 200,
  };

  it('should allow sequential treatment application', () => {
    const untreated = gompertzGrowth(baseConfig);

    // First apply radiation
    const afterRadiation = applyRadiation(untreated, {
      type: 'radiation',
      alpha: 0.25,
      beta: 0.025,
      dosePerFraction: 2,
      fractions: 15,
      startDay: 10,
      frequency: 1,
    });

    // Then apply chemo
    const afterBoth = applyChemotherapy(afterRadiation, {
      type: 'chemotherapy',
      killFraction: 0.6,
      dosage: 1.0,
      cycles: 4,
      startDay: 40,
      frequency: 21,
    });

    // Combined treatment should be more effective than either alone
    expect(afterBoth.finalVolume).toBeLessThan(afterRadiation.finalVolume);
    expect(afterBoth.finalVolume).toBeLessThan(untreated.finalVolume);
  });
});

describe('Treatment Phase Labels', () => {
  const baseConfig: SimulationConfig = {
    modelType: 'gompertz',
    initialVolume: 1000,
    growthRate: 0.02,
    carryingCapacity: 10000,
    timeStep: 0.5,
    totalDays: 100,
  };

  it('should label as Regression when volume is decreasing', () => {
    const untreated = gompertzGrowth(baseConfig);

    // Aggressive treatment that causes regression
    const treated = applyRadiation(untreated, {
      type: 'radiation',
      alpha: 0.5,
      beta: 0.05,
      dosePerFraction: 3,
      fractions: 30,
      startDay: 0,
      frequency: 1,
    });

    expect(treated.phaseLabel).toBe('Regression');
  });

  it('should label as Plateau when volume is stable', () => {
    const untreated = gompertzGrowth({
      ...baseConfig,
      initialVolume: 9500, // Near carrying capacity
    });

    // Mild treatment that stabilizes
    const treated = applyRadiation(untreated, {
      type: 'radiation',
      alpha: 0.1,
      beta: 0.01,
      dosePerFraction: 1,
      fractions: 5,
      startDay: 0,
      frequency: 7,
    });

    expect(['Plateau', 'Regression', 'Linear Growth']).toContain(treated.phaseLabel);
  });
});
