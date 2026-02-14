'use client';

import { useState, useEffect, useRef } from 'react';
import type { TreatmentConfig, TreatmentType } from '@/types';
import { PARAMETER_RANGES } from '@/lib/constants';

interface TreatmentToggleProps {
  treatment: TreatmentConfig;
  onChange: (treatment: TreatmentConfig) => void;
}

const TREATMENT_TYPES: { type: TreatmentType; label: string; color: string; bgColor: string }[] = [
  { type: 'chemotherapy', label: 'Chemo', color: 'text-blue-400', bgColor: 'bg-blue-500/20 border-blue-500' },
  { type: 'radiation', label: 'Radiation', color: 'text-yellow-400', bgColor: 'bg-yellow-500/20 border-yellow-500' },
  { type: 'immunotherapy', label: 'Immuno', color: 'text-purple-400', bgColor: 'bg-purple-500/20 border-purple-500' },
];

/**
 * TreatmentToggle — enable/disable treatment and configure parameters.
 * Collapsible panel with treatment type selector and parameter sliders.
 */
export function TreatmentToggle({ treatment, onChange }: TreatmentToggleProps) {
  const [isEnabled, setIsEnabled] = useState(treatment.type !== 'none');
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number | undefined>(undefined);

  // Measure content height for animation
  useEffect(() => {
    if (contentRef.current) {
      setContentHeight(contentRef.current.scrollHeight);
    }
  }, [treatment.type]);

  const handleToggle = () => {
    const newEnabled = !isEnabled;
    setIsEnabled(newEnabled);
    if (newEnabled) {
      onChange({ ...treatment, type: 'chemotherapy' });
    } else {
      onChange({ ...treatment, type: 'none' });
    }
  };

  const handleTypeChange = (type: TreatmentType) => {
    onChange({ ...treatment, type });
  };

  const handleParamChange = (key: keyof TreatmentConfig, value: number) => {
    onChange({ ...treatment, [key]: value });
  };

  const activeType = TREATMENT_TYPES.find((t) => t.type === treatment.type);

  return (
    <div className="space-y-4">
      {/* Header with toggle */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-300">Treatment</h3>
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          onClick={handleToggle}
          className={`
            relative inline-flex h-6 w-11 items-center rounded-full transition-colors
            focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900
            ${isEnabled ? 'bg-teal-500' : 'bg-slate-600'}
          `}
        >
          <span className="sr-only">Enable treatment</span>
          <span
            className={`
              inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform
              ${isEnabled ? 'translate-x-6' : 'translate-x-1'}
            `}
          />
        </button>
      </div>

      {/* Collapsible content */}
      <div
        className="overflow-hidden transition-all duration-300 ease-out"
        style={{ height: isEnabled ? contentHeight : 0 }}
      >
        <div ref={contentRef} className="space-y-4 pt-1">
          {/* Treatment type selector */}
          <div className="flex gap-2">
            {TREATMENT_TYPES.map((t) => {
              const isActive = treatment.type === t.type;
              return (
                <button
                  key={t.type}
                  type="button"
                  onClick={() => handleTypeChange(t.type)}
                  className={`
                    flex-1 rounded-lg border-2 px-3 py-2 text-sm font-medium transition-all
                    focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900
                    ${isActive
                      ? `${t.bgColor} ${t.color}`
                      : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                    }
                  `}
                  aria-pressed={isActive}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Parameter sliders */}
          <div className="space-y-4 rounded-lg border border-slate-700 bg-slate-800/50 p-4">
            {/* Start Day */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="treatment-startDay" className="text-sm text-slate-400">
                  Start Day
                </label>
                <span className={`text-sm font-mono ${activeType?.color ?? 'text-slate-400'}`}>
                  Day {treatment.startDay}
                </span>
              </div>
              <input
                id="treatment-startDay"
                type="range"
                min={PARAMETER_RANGES.startDay.min}
                max={PARAMETER_RANGES.startDay.max}
                step={PARAMETER_RANGES.startDay.step}
                value={treatment.startDay}
                onChange={(e) => handleParamChange('startDay', parseInt(e.target.value, 10))}
                className="w-full h-2 rounded-full appearance-none bg-slate-700 cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                  [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900
                  [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-teal-500
                  [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-slate-900 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-teal-500
                  focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900"
              />
            </div>

            {/* Dosage */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="treatment-dosage" className="text-sm text-slate-400">
                  Dosage
                </label>
                <span className={`text-sm font-mono ${activeType?.color ?? 'text-slate-400'}`}>
                  {(treatment.dosage * 100).toFixed(0)}%
                </span>
              </div>
              <input
                id="treatment-dosage"
                type="range"
                min={PARAMETER_RANGES.dosage.min}
                max={PARAMETER_RANGES.dosage.max}
                step={PARAMETER_RANGES.dosage.step}
                value={treatment.dosage}
                onChange={(e) => handleParamChange('dosage', parseFloat(e.target.value))}
                className="w-full h-2 rounded-full appearance-none bg-slate-700 cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                  [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900
                  [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-teal-500
                  [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-slate-900 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-teal-500
                  focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900"
              />
            </div>

            {/* Frequency */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="treatment-frequency" className="text-sm text-slate-400">
                  Frequency
                </label>
                <span className={`text-sm font-mono ${activeType?.color ?? 'text-slate-400'}`}>
                  Every {treatment.frequency} days
                </span>
              </div>
              <input
                id="treatment-frequency"
                type="range"
                min={PARAMETER_RANGES.frequency.min}
                max={PARAMETER_RANGES.frequency.max}
                step={PARAMETER_RANGES.frequency.step}
                value={treatment.frequency}
                onChange={(e) => handleParamChange('frequency', parseInt(e.target.value, 10))}
                className="w-full h-2 rounded-full appearance-none bg-slate-700 cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                  [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900
                  [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-teal-500
                  [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-slate-900 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-teal-500
                  focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900"
              />
            </div>

            {/* Radiation-specific: Alpha/Beta parameters */}
            {treatment.type === 'radiation' && (
              <>
                <div className="border-t border-slate-700 pt-4 mt-4">
                  <p className="text-xs text-slate-500 mb-3">Linear-Quadratic Model Parameters</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="treatment-alpha" className="text-sm text-slate-400">
                      Alpha (α)
                    </label>
                    <span className="text-sm font-mono text-yellow-400">
                      {treatment.alphaParam?.toFixed(2) ?? '0.30'} Gy⁻¹
                    </span>
                  </div>
                  <input
                    id="treatment-alpha"
                    type="range"
                    min={0.1}
                    max={0.5}
                    step={0.01}
                    value={treatment.alphaParam ?? 0.3}
                    onChange={(e) => handleParamChange('alphaParam', parseFloat(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none bg-slate-700 cursor-pointer
                      [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                      [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900
                      [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-yellow-500
                      [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full
                      [&::-moz-range-thumb]:bg-slate-900 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-yellow-500
                      focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 focus:ring-offset-slate-900"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="treatment-beta" className="text-sm text-slate-400">
                      Beta (β)
                    </label>
                    <span className="text-sm font-mono text-yellow-400">
                      {treatment.betaParam?.toFixed(3) ?? '0.030'} Gy⁻²
                    </span>
                  </div>
                  <input
                    id="treatment-beta"
                    type="range"
                    min={0.01}
                    max={0.1}
                    step={0.001}
                    value={treatment.betaParam ?? 0.03}
                    onChange={(e) => handleParamChange('betaParam', parseFloat(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none bg-slate-700 cursor-pointer
                      [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                      [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900
                      [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-yellow-500
                      [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full
                      [&::-moz-range-thumb]:bg-slate-900 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-yellow-500
                      focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 focus:ring-offset-slate-900"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TreatmentToggle;
