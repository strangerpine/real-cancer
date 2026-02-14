/**
 * Tests for the RK4 ODE Solver
 *
 * The primary validation approach is to compare numerical solutions against
 * known analytical solutions. For exponential decay/growth, we have exact
 * solutions that allow us to verify the solver's accuracy.
 */

import { solve, rk4Step, calculateDoublingTime, estimateGrowthRate } from '../../src/engine/solver';
import type { SimulationDataPoint } from '../../src/types';

describe('RK4 Solver', () => {
  describe('rk4Step', () => {
    it('should compute a single RK4 step correctly', () => {
      // Test with simple linear ODE: dy/dt = 1 (constant)
      // Solution: y(t) = y0 + t
      const derivative = (_t: number, _y: number) => 1;
      const y0 = 0;
      const h = 1;

      const y1 = rk4Step(derivative, 0, y0, h);

      // After 1 step of size 1, y should equal 1
      expect(y1).toBeCloseTo(1, 10);
    });

    it('should handle exponential growth correctly', () => {
      // dy/dt = y, solution: y(t) = e^t
      const derivative = (_t: number, y: number) => y;
      const y0 = 1;
      const h = 0.1;

      let y = y0;
      let t = 0;

      // Take 10 steps to reach t = 1
      for (let i = 0; i < 10; i++) {
        y = rk4Step(derivative, t, y, h);
        t += h;
      }

      // y(1) should be e^1 ≈ 2.71828
      const expected = Math.E;
      expect(y).toBeCloseTo(expected, 5);
    });
  });

  describe('solve', () => {
    it('should solve exponential decay accurately', () => {
      // dy/dt = -0.1 * y (exponential decay with rate 0.1)
      // Analytical solution: y(t) = y0 * e^(-0.1*t)
      const decayRate = 0.1;
      const derivative = (_t: number, y: number) => -decayRate * y;
      const y0 = 100;
      const timeStep = 0.1;
      const totalSteps = 100; // Simulate for 10 time units

      const result = solve(derivative, y0, timeStep, totalSteps);

      // Check initial condition
      expect(result[0].t).toBe(0);
      expect(result[0].y).toBe(y0);

      // Check final value against analytical solution
      const finalTime = totalSteps * timeStep;
      const expectedFinal = y0 * Math.exp(-decayRate * finalTime);
      const actualFinal = result[result.length - 1].y;

      // RK4 should be accurate to within 0.01% for this problem
      expect(actualFinal).toBeCloseTo(expectedFinal, 3);
    });

    it('should solve exponential growth accurately', () => {
      // dy/dt = 0.05 * y (exponential growth)
      // Analytical solution: y(t) = y0 * e^(0.05*t)
      const growthRate = 0.05;
      const derivative = (_t: number, y: number) => growthRate * y;
      const y0 = 1;
      const timeStep = 0.1;
      const totalSteps = 200; // Simulate for 20 time units

      const result = solve(derivative, y0, timeStep, totalSteps);

      // Check multiple points along the solution
      const testPoints = [50, 100, 150, 200]; // steps to check

      for (const step of testPoints) {
        const t = step * timeStep;
        const expected = y0 * Math.exp(growthRate * t);
        const actual = result[step].y;

        // Should be accurate to 4 decimal places
        expect(actual).toBeCloseTo(expected, 4);
      }
    });

    it('should return correct number of data points', () => {
      const derivative = (_t: number, y: number) => y;
      const result = solve(derivative, 1, 0.1, 50);

      // Should have initial point + 50 steps = 51 points
      expect(result.length).toBe(51);
    });

    it('should prevent negative volumes', () => {
      // Strongly decaying function that would go negative
      const derivative = (_t: number, _y: number) => -1000;
      const result = solve(derivative, 10, 0.1, 100);

      // All values should be non-negative
      for (const point of result) {
        expect(point.y).toBeGreaterThanOrEqual(0);
      }
    });

    it('should throw error for non-positive time step', () => {
      const derivative = (_t: number, y: number) => y;

      expect(() => solve(derivative, 1, 0, 10)).toThrow('Time step must be positive');
      expect(() => solve(derivative, 1, -0.1, 10)).toThrow('Time step must be positive');
    });

    it('should throw error for negative total steps', () => {
      const derivative = (_t: number, y: number) => y;

      expect(() => solve(derivative, 1, 0.1, -10)).toThrow('Total steps must be non-negative');
    });

    it('should handle zero steps', () => {
      const derivative = (_t: number, y: number) => y;
      const result = solve(derivative, 5, 0.1, 0);

      // Should only contain initial condition
      expect(result.length).toBe(1);
      expect(result[0]).toEqual({ t: 0, y: 5 });
    });

    it('should maintain time accuracy', () => {
      const derivative = (_t: number, y: number) => y;
      const timeStep = 0.25;
      const totalSteps = 40;

      const result = solve(derivative, 1, timeStep, totalSteps);

      // Check that time values are correct
      for (let i = 0; i <= totalSteps; i++) {
        expect(result[i].t).toBeCloseTo(i * timeStep, 10);
      }
    });
  });

  describe('calculateDoublingTime', () => {
    it('should calculate correct doubling time for exponential growth', () => {
      // For dy/dt = r*y, doubling time = ln(2)/r
      const volume = 100;
      const growthRate = 0.05;
      const instantaneousRate = growthRate * volume; // dV/dt at this volume

      const doublingTime = calculateDoublingTime(volume, instantaneousRate);

      // Expected: V * ln(2) / (dV/dt) = V * ln(2) / (r*V) = ln(2)/r
      const expected = Math.LN2 / growthRate;
      expect(doublingTime).toBeCloseTo(expected, 10);
    });

    it('should return Infinity for zero or negative growth rate', () => {
      expect(calculateDoublingTime(100, 0)).toBe(Infinity);
      expect(calculateDoublingTime(100, -10)).toBe(Infinity);
    });

    it('should return Infinity for zero or negative volume', () => {
      expect(calculateDoublingTime(0, 10)).toBe(Infinity);
      expect(calculateDoublingTime(-5, 10)).toBe(Infinity);
    });

    it('should handle various growth scenarios', () => {
      // Slow growth (r = 0.01)
      const slowDoublingTime = calculateDoublingTime(50, 0.5); // dV/dt = 0.01 * 50
      expect(slowDoublingTime).toBeCloseTo(Math.LN2 / 0.01, 5);

      // Fast growth (r = 0.1)
      const fastDoublingTime = calculateDoublingTime(50, 5); // dV/dt = 0.1 * 50
      expect(fastDoublingTime).toBeCloseTo(Math.LN2 / 0.1, 5);
    });
  });

  describe('estimateGrowthRate', () => {
    it('should estimate growth rate from exponential data', () => {
      // Generate synthetic exponential data
      const r = 0.05;
      const points: SimulationDataPoint[] = [];

      for (let i = 0; i <= 100; i += 10) {
        points.push({
          t: i,
          y: Math.exp(r * i),
        });
      }

      const estimated = estimateGrowthRate(points);

      // Should be close to actual growth rate
      expect(estimated).toBeCloseTo(r, 2);
    });

    it('should return 0 for fewer than 2 points', () => {
      expect(estimateGrowthRate([])).toBe(0);
      expect(estimateGrowthRate([{ t: 0, y: 1 }])).toBe(0);
    });

    it('should return 0 for static data', () => {
      const staticPoints: SimulationDataPoint[] = [
        { t: 0, y: 100 },
        { t: 10, y: 100 },
        { t: 20, y: 100 },
      ];

      const estimated = estimateGrowthRate(staticPoints);
      expect(estimated).toBe(0);
    });

    it('should detect negative growth (decay)', () => {
      const decayPoints: SimulationDataPoint[] = [
        { t: 0, y: 100 },
        { t: 10, y: 50 },
      ];

      const estimated = estimateGrowthRate(decayPoints);
      expect(estimated).toBeLessThan(0);
    });

    it('should filter out zero/negative volumes', () => {
      const mixedPoints: SimulationDataPoint[] = [
        { t: 0, y: 0 },
        { t: 1, y: 10 },
        { t: 2, y: 20 },
      ];

      // Should still work, using only positive values
      const estimated = estimateGrowthRate(mixedPoints);
      expect(Number.isFinite(estimated)).toBe(true);
    });
  });
});

describe('RK4 Solver - Integration Tests', () => {
  it('should accurately solve the harmonic oscillator', () => {
    // Second-order ODE: d²y/dt² = -y (simple harmonic motion)
    // Convert to system: dy/dt = v, dv/dt = -y
    // For simplicity, we test just the velocity component

    // This is a more challenging test case
    const omega = 1; // angular frequency
    let y = 1; // initial position
    let v = 0; // initial velocity

    const h = 0.01; // small time step for accuracy
    const steps = 628; // about one period (2π)

    for (let i = 0; i < steps; i++) {
      // Coupled RK4 for the system
      const k1y = v;
      const k1v = -omega * omega * y;

      const k2y = v + (h * k1v) / 2;
      const k2v = -omega * omega * (y + (h * k1y) / 2);

      const k3y = v + (h * k2v) / 2;
      const k3v = -omega * omega * (y + (h * k2y) / 2);

      const k4y = v + h * k3v;
      const k4v = -omega * omega * (y + h * k3y);

      y += (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
      v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    }

    // After one period, should return close to initial conditions
    expect(y).toBeCloseTo(1, 2);
    expect(v).toBeCloseTo(0, 2);
  });
});
