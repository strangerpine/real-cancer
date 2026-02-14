// =============================================================================
// OncSim — Formatting Utilities
// =============================================================================
// Zone: Shell
// Agent: Shell
//
// Pure functions for formatting numbers, volumes, cell counts, and time
// for display in the UI. No side effects.
// =============================================================================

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

/**
 * Format days as a human-readable duration.
 *
 * - < 7 days: "3 days"
 * - 7–59 days: "2.5 weeks"
 * - 60–729 days: "4.2 months"
 * - ≥ 730 days: "2.1 years"
 *
 * @param days - Number of days
 * @returns Formatted duration string
 */
export function formatDuration(days: number): string {
  if (days < 7) {
    return `${Math.round(days)} day${Math.round(days) !== 1 ? 's' : ''}`;
  }
  if (days < 60) {
    return `${(days / 7).toFixed(1)} weeks`;
  }
  if (days < 730) {
    return `${(days / 30.44).toFixed(1)} months`;
  }
  return `${(days / 365.25).toFixed(1)} years`;
}

// ---------------------------------------------------------------------------
// Rate Formatting
// ---------------------------------------------------------------------------

/**
 * Format a growth rate for display.
 *
 * @param rate - Growth rate per day
 * @returns "0.012/day"
 */
export function formatRate(rate: number): string {
  return `${rate.toFixed(4)}/day`;
}

// ---------------------------------------------------------------------------
// Conversion Utilities
// ---------------------------------------------------------------------------

/**
 * Convert tumor volume (mm³) to estimated cell count.
 * Uses the standard approximation: 1 mm³ ≈ 10⁶ cells.
 *
 * This is a rough estimate based on typical solid tumor cell density.
 * Actual density varies by tumor type and composition (stroma, necrosis, etc.)
 *
 * @param volumeMm3 - Tumor volume in mm³
 * @returns Estimated number of cells
 */
export function volumeToCellCount(volumeMm3: number): number {
  return volumeMm3 * CELLS_PER_MM3;
}

/**
 * Convert cell count to estimated tumor volume (mm³).
 *
 * @param cellCount - Number of cells
 * @returns Estimated tumor volume in mm³
 */
export function cellCountToVolume(cellCount: number): number {
  return cellCount / CELLS_PER_MM3;
}

/**
 * Convert tumor volume to an equivalent sphere radius in mm.
 * V = (4/3)πr³ → r = ∛(3V / 4π)
 *
 * Useful for the 3D visualization component.
 *
 * @param volumeMm3 - Tumor volume in mm³
 * @returns Sphere radius in mm
 */
export function volumeToRadius(volumeMm3: number): number {
  if (volumeMm3 <= 0) return 0;
  return Math.cbrt((3 * volumeMm3) / (4 * Math.PI));
}

// ---------------------------------------------------------------------------
// Number Formatting
// ---------------------------------------------------------------------------

/**
 * Format a number with locale-appropriate separators.
 *
 * @param value - Number to format
 * @param decimals - Number of decimal places (default: 0)
 * @returns Formatted number string (e.g., "1,234,567")
 */
export function formatNumber(value: number, decimals: number = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format a percentage.
 *
 * @param value - Decimal value (0.5 = 50%)
 * @param decimals - Number of decimal places (default: 1)
 * @returns Formatted percentage string (e.g., "50.0%")
 */
export function formatPercent(value: number, decimals: number = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}
