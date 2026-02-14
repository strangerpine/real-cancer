'use client';

import type { GrowthModel } from '@/types';
import { GROWTH_MODELS } from '@/lib/constants';

export interface MathExplainerProps {
  modelType: GrowthModel;
}

/**
 * MathExplainer — plain-English explanation of the active growth model equation.
 * Renders the equation, variable definitions, and biological interpretation.
 */
export default function MathExplainer({ modelType }: MathExplainerProps) {
  const model = GROWTH_MODELS.find((m) => m.id === modelType);

  if (!model) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Model Name */}
      <div>
        <h3 className="text-lg font-semibold text-teal-400">{model.name}</h3>
      </div>

      {/* Equation */}
      <div className="bg-slate-800 rounded-lg p-4">
        <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Differential Equation</p>
        <code className="text-xl font-mono text-white">{model.equation}</code>
      </div>

      {/* Variable Definitions */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="bg-slate-800/50 rounded-lg p-3">
          <span className="font-mono text-teal-400">V</span>
          <span className="text-slate-400 ml-2">= Tumor volume (mm³)</span>
        </div>
        <div className="bg-slate-800/50 rounded-lg p-3">
          <span className="font-mono text-teal-400">t</span>
          <span className="text-slate-400 ml-2">= Time (days)</span>
        </div>
        <div className="bg-slate-800/50 rounded-lg p-3">
          <span className="font-mono text-teal-400">r</span>
          <span className="text-slate-400 ml-2">= Growth rate (per day)</span>
        </div>
        {modelType !== 'exponential' && (
          <div className="bg-slate-800/50 rounded-lg p-3">
            <span className="font-mono text-teal-400">K</span>
            <span className="text-slate-400 ml-2">= Carrying capacity (mm³)</span>
          </div>
        )}
      </div>

      {/* Description */}
      <div>
        <p className="text-sm text-slate-300 leading-relaxed">{model.description}</p>
      </div>

      {/* Pros and Cons */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-green-900/20 border border-green-800/30 rounded-lg p-3">
          <p className="text-xs text-green-500 uppercase tracking-wider mb-1">Strengths</p>
          <p className="text-sm text-green-300">{model.pros}</p>
        </div>
        <div className="bg-amber-900/20 border border-amber-800/30 rounded-lg p-3">
          <p className="text-xs text-amber-500 uppercase tracking-wider mb-1">Limitations</p>
          <p className="text-sm text-amber-300">{model.cons}</p>
        </div>
      </div>
    </div>
  );
}
