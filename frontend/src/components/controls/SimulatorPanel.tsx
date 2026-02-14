'use client';

import type { SimulationConfig, TreatmentConfig, GrowthModel, CancerType } from '@/types';
import { ModelSelector } from './ModelSelector';
import ParameterControls from './ParameterControls';
import CancerPresetPicker from './CancerPresetPicker';
import TreatmentToggle from './TreatmentToggle';

export interface SimulatorPanelProps {
  config: SimulationConfig;
  treatment: TreatmentConfig;
  onConfigChange: (config: SimulationConfig) => void;
  onTreatmentChange: (treatment: TreatmentConfig) => void;
}

/**
 * SimulatorPanel — main control panel for the simulator.
 * Composes model selector, parameter controls, cancer preset picker, and treatment toggle.
 */
export default function SimulatorPanel({
  config,
  treatment,
  onConfigChange,
  onTreatmentChange,
}: SimulatorPanelProps) {
  const handleModelChange = (model: GrowthModel) => {
    onConfigChange({ ...config, modelType: model });
  };

  const handlePresetChange = (preset: CancerType) => {
    onConfigChange({ ...config, cancerPreset: preset });
  };

  return (
    <div className="space-y-6">
      {/* Cancer Type Selection */}
      <section>
        <h3 className="text-sm font-medium text-slate-300 mb-3">Cancer Type</h3>
        <CancerPresetPicker
          selected={config.cancerPreset}
          onChange={handlePresetChange}
        />
      </section>

      {/* Growth Model Selection */}
      <section>
        <ModelSelector
          selected={config.modelType}
          onChange={handleModelChange}
        />
      </section>

      {/* Parameter Sliders */}
      <section>
        <h3 className="text-sm font-medium text-slate-300 mb-3">Parameters</h3>
        <ParameterControls
          config={config}
          onChange={onConfigChange}
        />
      </section>

      {/* Treatment Configuration */}
      <section>
        <h3 className="text-sm font-medium text-slate-300 mb-3">Treatment</h3>
        <TreatmentToggle
          treatment={treatment}
          onChange={onTreatmentChange}
        />
      </section>
    </div>
  );
}
