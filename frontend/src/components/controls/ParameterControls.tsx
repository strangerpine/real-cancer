'use client';

import { useState } from 'react';
import type { SimulationConfig } from '@/types';
import { PARAMETER_RANGES } from '@/lib/constants';

interface ParameterControlsProps {
  config: SimulationConfig;
  onChange: (config: SimulationConfig) => void;
  isLocked?: boolean;
}

interface SliderConfig {
  key: keyof SimulationConfig;
  label: string;
  tooltip: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  format?: (value: number) => string;
}

const SLIDERS: SliderConfig[] = [
  {
    key: 'initialVolume',
    label: 'Initial Volume',
    tooltip: 'Starting tumor size. 1 mm³ contains about 1 million cells — too small to detect clinically.',
    min: PARAMETER_RANGES.initialVolume.min,
    max: PARAMETER_RANGES.initialVolume.max,
    step: PARAMETER_RANGES.initialVolume.step,
    unit: 'mm³',
    format: (v) => v.toFixed(1),
  },
  {
    key: 'growthRate',
    label: 'Growth Rate',
    tooltip: 'How fast the tumor doubles. Higher values = more aggressive cancer. Typical range: 0.005–0.03 per day.',
    min: PARAMETER_RANGES.growthRate.min,
    max: PARAMETER_RANGES.growthRate.max,
    step: PARAMETER_RANGES.growthRate.step,
    unit: '/day',
    format: (v) => v.toFixed(3),
  },
  {
    key: 'carryingCapacity',
    label: 'Carrying Capacity',
    tooltip: 'Maximum tumor size before resources run out. Larger tumors outgrow their blood supply and slow down.',
    min: PARAMETER_RANGES.carryingCapacity.min,
    max: PARAMETER_RANGES.carryingCapacity.max,
    step: PARAMETER_RANGES.carryingCapacity.step,
    unit: 'mm³',
    format: (v) => v.toLocaleString(),
  },
  {
    key: 'totalDays',
    label: 'Simulation Days',
    tooltip: 'How many days to simulate. Longer simulations show the full growth curve and treatment effects.',
    min: PARAMETER_RANGES.totalDays.min,
    max: PARAMETER_RANGES.totalDays.max,
    step: PARAMETER_RANGES.totalDays.step,
    unit: 'days',
    format: (v) => v.toString(),
  },
];

/**
 * ParameterControls — sliders for simulation parameters.
 * Shows label, current value, min/max, and tooltip with plain English explanation.
 */
export function ParameterControls({ config, onChange, isLocked = false }: ParameterControlsProps) {
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  const handleChange = (key: keyof SimulationConfig, value: number) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-300">Parameters</h3>
        {isLocked && (
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Preset locked
          </span>
        )}
      </div>

      <div className="space-y-5">
        {SLIDERS.map((slider) => {
          const value = config[slider.key] as number;
          const displayValue = slider.format ? slider.format(value) : value.toString();
          const percentage = ((value - slider.min) / (slider.max - slider.min)) * 100;

          return (
            <div key={slider.key} className="space-y-2">
              {/* Label row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor={`slider-${slider.key}`}
                    className={`text-sm ${isLocked ? 'text-slate-500' : 'text-slate-300'}`}
                  >
                    {slider.label}
                  </label>
                  {/* Tooltip button */}
                  <button
                    type="button"
                    className="relative text-slate-500 hover:text-slate-400 focus:outline-none focus:text-teal-500"
                    onMouseEnter={() => setActiveTooltip(slider.key)}
                    onMouseLeave={() => setActiveTooltip(null)}
                    onFocus={() => setActiveTooltip(slider.key)}
                    onBlur={() => setActiveTooltip(null)}
                    aria-label={`Info about ${slider.label}`}
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {/* Tooltip */}
                    {activeTooltip === slider.key && (
                      <div className="absolute left-6 top-0 z-20 w-64 rounded-lg border border-slate-700 bg-slate-800 p-3 text-left text-xs text-slate-300 shadow-xl">
                        {slider.tooltip}
                      </div>
                    )}
                  </button>
                </div>
                {/* Value display */}
                <span className={`text-sm font-mono ${isLocked ? 'text-slate-500' : 'text-teal-400'}`}>
                  {displayValue} {slider.unit}
                </span>
              </div>

              {/* Slider */}
              <div className="relative">
                <input
                  id={`slider-${slider.key}`}
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={value}
                  onChange={(e) => handleChange(slider.key, parseFloat(e.target.value))}
                  disabled={isLocked}
                  className={`
                    w-full h-2 rounded-full appearance-none cursor-pointer
                    focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900
                    ${isLocked
                      ? 'bg-slate-700 cursor-not-allowed'
                      : 'bg-slate-700'
                    }
                    [&::-webkit-slider-thumb]:appearance-none
                    [&::-webkit-slider-thumb]:w-4
                    [&::-webkit-slider-thumb]:h-4
                    [&::-webkit-slider-thumb]:rounded-full
                    [&::-webkit-slider-thumb]:border-2
                    [&::-webkit-slider-thumb]:border-teal-500
                    [&::-webkit-slider-thumb]:transition-all
                    ${isLocked
                      ? '[&::-webkit-slider-thumb]:bg-slate-600 [&::-webkit-slider-thumb]:border-slate-500'
                      : '[&::-webkit-slider-thumb]:bg-slate-900 [&::-webkit-slider-thumb]:hover:bg-teal-500'
                    }
                    [&::-moz-range-thumb]:w-4
                    [&::-moz-range-thumb]:h-4
                    [&::-moz-range-thumb]:rounded-full
                    [&::-moz-range-thumb]:border-2
                    [&::-moz-range-thumb]:border-teal-500
                    ${isLocked
                      ? '[&::-moz-range-thumb]:bg-slate-600 [&::-moz-range-thumb]:border-slate-500'
                      : '[&::-moz-range-thumb]:bg-slate-900 [&::-moz-range-thumb]:hover:bg-teal-500'
                    }
                  `}
                  style={{
                    background: isLocked
                      ? undefined
                      : `linear-gradient(to right, #14b8a6 0%, #14b8a6 ${percentage}%, #334155 ${percentage}%, #334155 100%)`,
                  }}
                />
              </div>

              {/* Min/Max labels */}
              <div className="flex justify-between text-xs text-slate-600">
                <span>{slider.min}{slider.unit}</span>
                <span>{slider.max.toLocaleString()}{slider.unit}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ParameterControls;
