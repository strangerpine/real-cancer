import { describe, expect, it } from 'vitest';
import { formatCellCount, formatDay, formatVolume } from './formatters';

describe('display formatting', () => {
  it('switches volume units at the display thresholds', () => {
    expect(formatVolume(999)).toBe('999.0 mm³');
    expect(formatVolume(1_000)).toBe('1.00 cm³');
    expect(formatVolume(1_000_000)).toBe('1.00 L');
  });

  it('abbreviates large counts and rounds day labels', () => {
    expect(formatCellCount(123)).toBe('123 cells');
    expect(formatCellCount(1_200)).toBe('~1.2K cells');
    expect(formatDay(2.8)).toBe('Day 3');
  });
});
