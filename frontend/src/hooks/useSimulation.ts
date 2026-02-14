'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import type {
  SimulationConfig,
  SimulationOutput,
  TreatmentConfig,
  GrowthModel,
  CancerType,
} from '@/types';
import { runSimulation } from '@/engine';
import {
  CANCER_PRESETS,
  DEFAULT_SIMULATION_CONFIG,
  DEFAULT_TREATMENT_CONFIG,
} from '@/lib/constants';
import { useAnimationFrame } from './useAnimationFrame';

/** Speed of playback in days per second */
const PLAYBACK_SPEED = 10;
/** Debounce delay for config changes in ms */
const DEBOUNCE_MS = 100;

export interface UseSimulationReturn {
  /** Current simulation configuration */
  config: SimulationConfig;
  /** Current treatment configuration */
  treatment: TreatmentConfig;
  /** Simulation output data */
  output: SimulationOutput | null;
  /** Current day being displayed */
  currentDay: number;
  /** Whether playback is running */
  isRunning: boolean;
  /** Update simulation configuration */
  updateConfig: (updates: Partial<SimulationConfig>) => void;
  /** Update treatment configuration */
  updateTreatment: (updates: Partial<TreatmentConfig>) => void;
  /** Start playback */
  play: () => void;
  /** Pause playback */
  pause: () => void;
  /** Reset simulation to day 0 */
  reset: () => void;
  /** Set current day manually */
  setDay: (day: number) => void;
  /** Select a cancer preset */
  selectPreset: (preset: CancerType) => void;
  /** Select a growth model */
  selectModel: (model: GrowthModel) => void;
}

/**
 * Core simulation hook that manages the entire simulation state.
 * Handles configuration, treatment, playback, and output computation.
 */
export function useSimulation(): UseSimulationReturn {
  // Core state
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);
  const [treatment, setTreatment] = useState<TreatmentConfig>(DEFAULT_TREATMENT_CONFIG);
  const [output, setOutput] = useState<SimulationOutput | null>(null);
  const [currentDay, setCurrentDay] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  // Debounce timer ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Pending config for debouncing
  const pendingConfigRef = useRef<{ config: SimulationConfig; treatment: TreatmentConfig } | null>(null);

  /**
   * Run simulation with current config and treatment.
   * Called after debounce delay when config changes.
   */
  const computeSimulation = useCallback((simConfig: SimulationConfig, simTreatment: TreatmentConfig) => {
    try {
      const result = runSimulation(simConfig, simTreatment);
      setOutput(result);
    } catch (error) {
      console.error('Simulation error:', error);
      setOutput(null);
    }
  }, []);

  /**
   * Debounced config update to avoid expensive recomputation on every slider move.
   */
  const debouncedCompute = useCallback((newConfig: SimulationConfig, newTreatment: TreatmentConfig) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    pendingConfigRef.current = { config: newConfig, treatment: newTreatment };
    debounceRef.current = setTimeout(() => {
      if (pendingConfigRef.current) {
        computeSimulation(pendingConfigRef.current.config, pendingConfigRef.current.treatment);
        pendingConfigRef.current = null;
      }
    }, DEBOUNCE_MS);
  }, [computeSimulation]);

  // Initial computation
  useEffect(() => {
    computeSimulation(config, treatment);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  /**
   * Update configuration with partial updates.
   */
  const updateConfig = useCallback((updates: Partial<SimulationConfig>) => {
    setConfig((prev) => {
      const newConfig = { ...prev, ...updates };
      debouncedCompute(newConfig, treatment);
      return newConfig;
    });
  }, [debouncedCompute, treatment]);

  /**
   * Update treatment configuration.
   */
  const updateTreatment = useCallback((updates: Partial<TreatmentConfig>) => {
    setTreatment((prev) => {
      const newTreatment = { ...prev, ...updates };
      debouncedCompute(config, newTreatment);
      return newTreatment;
    });
  }, [config, debouncedCompute]);

  /**
   * Select a cancer preset and apply its default parameters.
   */
  const selectPreset = useCallback((presetId: CancerType) => {
    if (presetId === 'custom') {
      setConfig((prev) => ({ ...prev, cancerPreset: 'custom' }));
      return;
    }

    const presetData = CANCER_PRESETS.find((p) => p.id === presetId);
    if (presetData) {
      const newConfig: SimulationConfig = {
        ...config,
        cancerPreset: presetId,
        growthRate: presetData.growthRate,
        carryingCapacity: presetData.carryingCapacity,
      };
      setConfig(newConfig);
      debouncedCompute(newConfig, treatment);
    }
  }, [config, treatment, debouncedCompute]);

  /**
   * Select a growth model.
   */
  const selectModel = useCallback((model: GrowthModel) => {
    updateConfig({ modelType: model });
  }, [updateConfig]);

  /**
   * Playback controls
   */
  const play = useCallback(() => {
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setCurrentDay(0);
  }, []);

  const setDay = useCallback((day: number) => {
    const clampedDay = Math.max(0, Math.min(day, config.totalDays));
    setCurrentDay(clampedDay);
  }, [config.totalDays]);

  /**
   * Animation frame callback for playback.
   * Advances currentDay based on elapsed time.
   */
  const animationCallback = useCallback((deltaTime: number) => {
    setCurrentDay((prev) => {
      const increment = (deltaTime / 1000) * PLAYBACK_SPEED;
      const next = prev + increment;
      if (next >= config.totalDays) {
        setIsRunning(false);
        return config.totalDays;
      }
      return next;
    });
  }, [config.totalDays]);

  // Use animation frame for smooth playback
  useAnimationFrame(animationCallback, isRunning);

  // Memoize return value to prevent unnecessary rerenders
  const returnValue = useMemo<UseSimulationReturn>(() => ({
    config,
    treatment,
    output,
    currentDay,
    isRunning,
    updateConfig,
    updateTreatment,
    play,
    pause,
    reset,
    setDay,
    selectPreset,
    selectModel,
  }), [
    config,
    treatment,
    output,
    currentDay,
    isRunning,
    updateConfig,
    updateTreatment,
    play,
    pause,
    reset,
    setDay,
    selectPreset,
    selectModel,
  ]);

  return returnValue;
}

export default useSimulation;
