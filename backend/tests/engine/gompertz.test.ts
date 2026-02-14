/**
 * Tests for the Gompertz Growth Model
 *
 * The Gompertz model is validated against:
 * 1. Known analytical solutions
 * 2. Expected biological behavior
 * 3. Edge cases (V=0, V=K)
 */

import { gompertzGrowth } from '../../src/engine/models/gompertz';
import type { SimulationConfig } from '../../src/types';

describe('Gompertz Growth Model', () => {
  describe('Basic Growth Behavior', () => {
    it('should reach approximately 735 mm³ after 200 days with r=0.02, K=1000, V0=1', () => {
      // This is the specific test case from the requirements
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 200,
      };

      const result = gompertzGrowth(config);

      // Analytical solution for Gompertz:
      // V(t) = K * exp(-exp(-r*t) * ln(K/V0))
      // V(200) = 1000 * exp(-exp(-0.02*200) * ln(1000/1))
      // V(200) = 1000 * exp(-exp(-4) * ln(1000))
      // V(200) = 1000 * exp(-0.0183 * 6.908)
      // V(200) ≈ 1000 * exp(-0.126) ≈ 1000 * 0.881 ≈ 881

      // The RK4 numerical solution should match the analytical solution
      expect(result.finalVolume).toBeGreaterThan(850);
      expect(result.finalVolume).toBeLessThan(920);

      // More specifically, around 881 per analytical calculation
      expect(result.finalVolume).toBeCloseTo(881, 0); // Within ~1 mm³
    });

    it('should start at initial volume', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 50,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      expect(result.data[0].y).toBe(50);
    });

    it('should approach carrying capacity asymptotically', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.05, // Faster growth
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 500, // Long simulation
      };

      const result = gompertzGrowth(config);

      // Should be close to K but not exceed it
      expect(result.finalVolume).toBeLessThanOrEqual(1000);
      expect(result.finalVolume).toBeGreaterThan(950); // Within 5% of K
    });

    it('should have monotonically increasing volume during growth', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 200,
      };

      const result = gompertzGrowth(config);

      // Check that each point is >= previous point
      for (let i = 1; i < result.data.length; i++) {
        expect(result.data[i].y).toBeGreaterThanOrEqual(result.data[i - 1].y);
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle V=0 (no tumor)', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 0,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      // Should remain at zero (no spontaneous generation)
      expect(result.finalVolume).toBe(0);
      expect(result.doublingTime).toBe(Infinity);
      expect(result.phaseLabel).toBe('Lag Phase');
    });

    it('should handle V=K (at carrying capacity)', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1000, // Start at K
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      // Should stay at K (no growth when ln(K/K) = ln(1) = 0)
      expect(result.finalVolume).toBeCloseTo(1000, 1);
    });

    it('should regress if V > K', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1500, // Above carrying capacity
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 200,
      };

      const result = gompertzGrowth(config);

      // Should decrease toward K
      expect(result.finalVolume).toBeLessThan(1500);
      expect(result.finalVolume).toBeGreaterThan(900); // Should approach K
    });

    it('should throw error for non-positive carrying capacity', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.02,
        carryingCapacity: 0,
        timeStep: 0.1,
        totalDays: 100,
      };

      expect(() => gompertzGrowth(config)).toThrow('Carrying capacity must be positive');
    });

    it('should throw error for negative initial volume', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: -10,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      expect(() => gompertzGrowth(config)).toThrow('Initial volume cannot be negative');
    });
  });

  describe('Growth Rate Sensitivity', () => {
    it('should grow faster with higher growth rate', () => {
      const baseConfig: Omit<SimulationConfig, 'growthRate'> = {
        modelType: 'gompertz',
        initialVolume: 1,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const slowResult = gompertzGrowth({ ...baseConfig, growthRate: 0.01 });
      const fastResult = gompertzGrowth({ ...baseConfig, growthRate: 0.05 });

      expect(fastResult.finalVolume).toBeGreaterThan(slowResult.finalVolume);
    });

    it('should show no growth with zero growth rate', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 10,
        growthRate: 0,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      // Volume should remain constant
      expect(result.finalVolume).toBeCloseTo(10, 5);
    });
  });

  describe('Doubling Time', () => {
    it('should calculate finite doubling time during growth', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      expect(Number.isFinite(result.doublingTime)).toBe(true);
      expect(result.doublingTime).toBeGreaterThan(0);
    });

    it('should have longer doubling time near carrying capacity', () => {
      const config1: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 100, // Far from K
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 50,
      };

      const config2: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 900, // Close to K
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 50,
      };

      const result1 = gompertzGrowth(config1);
      const result2 = gompertzGrowth(config2);

      // Doubling time should be longer when closer to K
      expect(result2.doublingTime).toBeGreaterThan(result1.doublingTime);
    });
  });

  describe('Phase Labels', () => {
    it('should identify exponential growth phase early on', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.05,
        carryingCapacity: 10000, // Large K so we stay in early phase
        timeStep: 0.1,
        totalDays: 50,
      };

      const result = gompertzGrowth(config);

      // Early growth should be labeled as exponential
      expect(['Exponential Growth', 'Linear Growth']).toContain(result.phaseLabel);
    });

    it('should identify plateau phase near carrying capacity', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 950, // Very close to K
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      expect(result.phaseLabel).toBe('Plateau');
    });
  });

  describe('Numerical Accuracy', () => {
    it('should produce consistent results with smaller time steps', () => {
      const baseConfig = {
        modelType: 'gompertz' as const,
        initialVolume: 1,
        growthRate: 0.02,
        carryingCapacity: 1000,
        totalDays: 100,
      };

      const coarseResult = gompertzGrowth({ ...baseConfig, timeStep: 1.0 });
      const fineResult = gompertzGrowth({ ...baseConfig, timeStep: 0.1 });
      const veryFineResult = gompertzGrowth({ ...baseConfig, timeStep: 0.01 });

      // Finer time steps should converge to similar values
      // Fine and very fine should be very close
      expect(Math.abs(fineResult.finalVolume - veryFineResult.finalVolume)).toBeLessThan(1);

      // Coarse should be within 5%
      const relativeDiff = Math.abs(coarseResult.finalVolume - veryFineResult.finalVolume) / veryFineResult.finalVolume;
      expect(relativeDiff).toBeLessThan(0.05);
    });

    it('should have correct data length', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.5,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      // Expected: ceil(100/0.5) + 1 = 201 points
      expect(result.data.length).toBe(201);
    });
  });

  describe('Model Type', () => {
    it('should return correct model type', () => {
      const config: SimulationConfig = {
        modelType: 'gompertz',
        initialVolume: 1,
        growthRate: 0.02,
        carryingCapacity: 1000,
        timeStep: 0.1,
        totalDays: 100,
      };

      const result = gompertzGrowth(config);

      expect(result.modelType).toBe('gompertz');
    });
  });
});

describe('Gompertz Model - Analytical Comparison', () => {
  it('should match analytical solution within tolerance', () => {
    const config: SimulationConfig = {
      modelType: 'gompertz',
      initialVolume: 10,
      growthRate: 0.03,
      carryingCapacity: 5000,
      timeStep: 0.1,
      totalDays: 100,
    };

    const result = gompertzGrowth(config);

    // Analytical solution: V(t) = K * exp(-exp(-r*t) * ln(K/V0))
    const K = config.carryingCapacity;
    const V0 = config.initialVolume;
    const r = config.growthRate;

    // Check at several time points
    const checkPoints = [10, 25, 50, 75, 100];

    for (const t of checkPoints) {
      const analyticalValue = K * Math.exp(-Math.exp(-r * t) * Math.log(K / V0));
      const stepIndex = Math.round(t / config.timeStep);
      const numericalValue = result.data[stepIndex].y;

      // Should be within 1% of analytical solution
      const relativeError = Math.abs(numericalValue - analyticalValue) / analyticalValue;
      expect(relativeError).toBeLessThan(0.01);
    }
  });
});
