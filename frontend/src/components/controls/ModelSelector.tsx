'use client';

import type { GrowthModel } from '@/types';
import { GROWTH_MODELS } from '@/lib/constants';

interface ModelSelectorProps {
  selected: GrowthModel;
  onChange: (model: GrowthModel) => void;
}

/**
 * ModelSelector — toggle between exponential, logistic, and Gompertz models.
 * Displays three cards with model name, equation, and one-line description.
 */
export function ModelSelector({ selected, onChange }: ModelSelectorProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-slate-300">Growth Model</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {GROWTH_MODELS.map((model) => {
          const isSelected = selected === model.id;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => onChange(model.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onChange(model.id);
                }
              }}
              className={`
                relative flex flex-col items-start rounded-lg border-2 p-4 text-left
                transition-all duration-200 ease-out
                focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900
                ${isSelected
                  ? 'border-teal-500 bg-teal-500/10 shadow-[0_0_20px_rgba(20,184,166,0.15)]'
                  : 'border-slate-700 bg-slate-800/50 hover:border-slate-600 hover:bg-slate-800'
                }
              `}
              aria-pressed={isSelected}
              title={`Select ${model.name} growth model`}
            >
              {/* Model name */}
              <span className={`text-sm font-semibold ${isSelected ? 'text-teal-400' : 'text-slate-200'}`}>
                {model.name}
              </span>

              {/* Equation */}
              <code className="mt-2 text-xs font-mono text-slate-400">
                {model.equation}
              </code>

              {/* One-line description */}
              <p className="mt-2 text-xs text-slate-500 line-clamp-2">
                {model.pros}
              </p>

              {/* Selected indicator */}
              {isSelected && (
                <div className="absolute right-2 top-2 h-2 w-2 rounded-full bg-teal-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ModelSelector;
