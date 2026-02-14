'use client';

import { useState, useRef, useEffect } from 'react';
import type { CancerType } from '@/types';
import { CANCER_PRESETS } from '@/lib/constants';

interface CancerPresetPickerProps {
  selected: CancerType;
  onChange: (type: CancerType) => void;
}

/**
 * CancerPresetPicker — dropdown to select a cancer type preset.
 * Shows cancer name and doubling time. "Custom" option unlocks manual parameter input.
 */
export function CancerPresetPicker({ selected, onChange }: CancerPresetPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const selectedPreset = selected === 'custom'
    ? null
    : CANCER_PRESETS.find((p) => p.id === selected);

  const displayName = selectedPreset ? selectedPreset.name : 'Custom Parameters';
  const displayDetail = selectedPreset
    ? `Doubling time: ~${selectedPreset.doublingTimeDays} days`
    : 'Manual parameter entry';

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-slate-300">Cancer Type</h3>
      <div ref={dropdownRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`
            flex w-full items-center justify-between rounded-lg border-2 px-4 py-3 text-left
            transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900
            ${isOpen
              ? 'border-teal-500 bg-slate-800'
              : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
            }
          `}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        >
          <div className="flex flex-col">
            <span className="text-sm font-medium text-slate-200">{displayName}</span>
            <span className="text-xs text-slate-500">{displayDetail}</span>
          </div>
          <svg
            className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Dropdown menu */}
        {isOpen && (
          <div
            className="absolute z-10 mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 shadow-xl"
            role="listbox"
            aria-label="Select cancer type"
          >
            {/* Cancer presets */}
            {CANCER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                role="option"
                aria-selected={selected === preset.id}
                onClick={() => {
                  onChange(preset.id);
                  setIsOpen(false);
                }}
                className={`
                  flex w-full flex-col px-4 py-3 text-left transition-colors
                  first:rounded-t-lg hover:bg-slate-700/50
                  focus:bg-slate-700/50 focus:outline-none
                  ${selected === preset.id ? 'bg-teal-500/10' : ''}
                `}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${selected === preset.id ? 'text-teal-400' : 'text-slate-200'}`}>
                    {preset.name}
                  </span>
                  {selected === preset.id && (
                    <svg className="h-4 w-4 text-teal-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  Doubling time: ~{preset.doublingTimeDays} days
                </span>
              </button>
            ))}

            {/* Divider */}
            <div className="border-t border-slate-700" />

            {/* Custom option */}
            <button
              type="button"
              role="option"
              aria-selected={selected === 'custom'}
              onClick={() => {
                onChange('custom');
                setIsOpen(false);
              }}
              className={`
                flex w-full flex-col rounded-b-lg px-4 py-3 text-left transition-colors
                hover:bg-slate-700/50 focus:bg-slate-700/50 focus:outline-none
                ${selected === 'custom' ? 'bg-teal-500/10' : ''}
              `}
            >
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium ${selected === 'custom' ? 'text-teal-400' : 'text-slate-200'}`}>
                  Custom Parameters
                </span>
                {selected === 'custom' && (
                  <svg className="h-4 w-4 text-teal-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <span className="text-xs text-slate-500">
                Unlock manual parameter entry
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default CancerPresetPicker;
