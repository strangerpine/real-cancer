// Pure formatting utilities for volumes, cell counts, and simulation days.

import { CELLS_PER_MM3 } from '@/lib/constants';

// ---------------------------------------------------------------------------
// Volume Formatting
// ---------------------------------------------------------------------------

/**
 * Format a tumor volume in mm³ for display.
 *
 * - < 1 mm³: shows 2 decimal places ("0.45 mm³")
 * - 1–999 mm³: shows 1 decimal place ("45.2 mm³")
 * - 1,000–999,999 mm³: shows as cm³ ("4.52 cm³") [1 cm³ = 1000 mm³]
 * - ≥ 1,000,000 mm³: shows as L ("1.23 L")
 *
 * @param volumeMm3 - Tumor volume in cubic millimeters
 * @returns Formatted volume string with unit
 */
export function formatVolume(volumeMm3: number): string {
  if (volumeMm3 < 0) return '0 mm³';

  if (volumeMm3 < 1) {
    return `${volumeMm3.toFixed(2)} mm³`;
  }
  if (volumeMm3 < 1_000) {
    return `${volumeMm3.toFixed(1)} mm³`;
  }
  if (volumeMm3 < 1_000_000) {
    const cm3 = volumeMm3 / 1_000;
    return `${cm3.toFixed(2)} cm³`;
  }
  const liters = volumeMm3 / 1_000_000;
  return `${liters.toFixed(2)} L`;
}

// ---------------------------------------------------------------------------
// Cell Count Formatting
// ---------------------------------------------------------------------------

/**
 * Format a cell count for display using SI prefixes.
 *
 * - < 1,000: "500 cells"
 * - 1,000–999,999: "~45.2K cells"
 * - 1,000,000–999,999,999: "~1.2M cells"
 * - ≥ 1,000,000,000: "~3.4B cells"
 *
 * All values above 1K are approximate (prefixed with ~).
 *
 * @param count - Number of cells
 * @returns Formatted cell count string
 */
export function formatCellCount(count: number): string {
  if (count < 0) return '0 cells';

  if (count < 1_000) {
    return `${Math.round(count)} cells`;
  }
  if (count < 1_000_000) {
    return `~${(count / 1_000).toFixed(1)}K cells`;
  }
  if (count < 1_000_000_000) {
    return `~${(count / 1_000_000).toFixed(1)}M cells`;
  }
  return `~${(count / 1_000_000_000).toFixed(1)}B cells`;
}

// ---------------------------------------------------------------------------
// Time Formatting
// ---------------------------------------------------------------------------

/**
 * Format a simulation day for display.
 *
 * @param day - Day number (0-indexed)
 * @returns "Day 0", "Day 120", etc.
 */
export function formatDay(day: number): string {
  return `Day ${Math.round(day)}`;
}

// ---------------------------------------------------------------------------
// Conversion Utilities
// ---------------------------------------------------------------------------

/**
 * Convert tumor volume (mm³) to estimated cell count (1 mm³ ≈ 10⁶ cells).
 *
 * @param volumeMm3 - Tumor volume in mm³
 * @returns Estimated number of cells
 */
export function volumeToCellCount(volumeMm3: number): number {
  return volumeMm3 * CELLS_PER_MM3;
}
