// =============================================================================
// OncSim — Simulator Page
// =============================================================================
// Zone: Shell
// Composes visualization (Zone 2) and controls (Zone 3) into the main app
// =============================================================================

'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// Import components from Zone 2 (Render)
import TumorVisualization3D from '@/components/visualization/TumorVisualization3D';

// Dynamic imports for heavy components to improve initial load
const GrowthCurveChart = dynamic(
  () => import('@/components/visualization/GrowthCurveChart'),
  {
    loading: () => <ChartPlaceholder />,
    ssr: false,
  }
);

const TimelineSlider = dynamic(
  () => import('@/components/visualization/TimelineSlider'),
  {
    loading: () => <SliderPlaceholder />,
    ssr: false,
  }
);

// Import components from Zone 3 (Controls)
const SimulatorPanel = dynamic(
  () => import('@/components/controls/SimulatorPanel'),
  {
    loading: () => <ControlsPlaceholder />,
    ssr: false,
  }
);

const MathExplainer = dynamic(
  () => import('@/components/controls/MathExplainer'),
  {
    loading: () => <ExplainerPlaceholder />,
    ssr: false,
  }
);

// Import types and constants
import type { SimulationConfig, TreatmentConfig, SimulationOutput } from '@/types';
import { DEFAULT_SIMULATION_CONFIG, DEFAULT_TREATMENT_CONFIG } from '@/lib/constants';
import { formatVolume, formatDay, formatCellCount, volumeToCellCount } from '@/lib/formatters';
import { runSimulation } from '@/engine';

// ---------------------------------------------------------------------------
// Placeholder Components (shown while dynamic imports load)
// ---------------------------------------------------------------------------

function ChartPlaceholder() {
  return (
    <div className="onc-card h-full min-h-[300px] flex items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-slate-500">Loading chart...</p>
      </div>
    </div>
  );
}

function SliderPlaceholder() {
  return (
    <div className="onc-card h-16 animate-pulse bg-surface-light" />
  );
}

function ControlsPlaceholder() {
  return (
    <div className="onc-card h-full min-h-[400px] animate-pulse">
      <div className="space-y-4">
        <div className="h-6 w-1/2 rounded bg-surface-lighter" />
        <div className="h-10 rounded bg-surface-lighter" />
        <div className="h-10 rounded bg-surface-lighter" />
        <div className="h-10 rounded bg-surface-lighter" />
      </div>
    </div>
  );
}

function ExplainerPlaceholder() {
  return (
    <div className="onc-card animate-pulse">
      <div className="h-6 w-1/3 rounded bg-surface-lighter" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Header Component
// ---------------------------------------------------------------------------

function Header() {
  return (
    <header className="border-b border-surface-border bg-surface/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="flex items-center justify-between px-4 py-3 lg:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
            <svg
              className="h-5 w-5 text-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
          </div>
          <span className="text-xl font-bold text-white">OncSim</span>
        </Link>

        {/* Back button */}
        <Link
          href="/"
          className="onc-btn-ghost"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span className="hidden sm:inline">Back to Home</span>
        </Link>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Educational Disclaimer Banner
// ---------------------------------------------------------------------------

function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-warning/10 border-b border-warning/20 px-4 py-2">
      <div className="flex items-center justify-between gap-4 text-sm">
        <p className="text-warning-light">
          <strong>Educational Tool:</strong> This simulation is for learning purposes only and should not be used for medical decisions.
        </p>
        <button
          onClick={() => setDismissed(true)}
          className="shrink-0 text-warning hover:text-warning-light transition-colors"
          aria-label="Dismiss banner"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stats Display
// ---------------------------------------------------------------------------

interface StatsDisplayProps {
  currentVolume: number;
  doublingTime: number;
  phaseLabel: string;
  currentDay: number;
}

function StatsDisplay({ currentVolume, doublingTime, phaseLabel, currentDay }: StatsDisplayProps) {
  const cellCount = volumeToCellCount(currentVolume);
  const formattedDoublingTime = doublingTime > 0 ? `${doublingTime.toFixed(1)} days` : 'N/A';

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div className="onc-card text-center py-3">
        <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Volume</p>
        <p className="text-lg font-bold text-primary">{formatVolume(currentVolume)}</p>
      </div>
      <div className="onc-card text-center py-3">
        <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Cell Count</p>
        <p className="text-lg font-bold text-accent">{formatCellCount(cellCount)}</p>
      </div>
      <div className="onc-card text-center py-3">
        <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Doubling Time</p>
        <p className="text-lg font-bold text-yellow-400">{formattedDoublingTime}</p>
      </div>
      <div className="onc-card text-center py-3">
        <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Phase</p>
        <p className="text-lg font-bold text-white">{phaseLabel}</p>
      </div>
      <div className="onc-card text-center py-3">
        <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Day</p>
        <p className="text-lg font-bold text-white">{formatDay(currentDay)}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Simulator Page
// ---------------------------------------------------------------------------

export default function SimulatorPage() {
  // Simulation state
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);
  const [treatment, setTreatment] = useState<TreatmentConfig>(DEFAULT_TREATMENT_CONFIG);
  const [isRunning, setIsRunning] = useState(false);
  const [currentDay, setCurrentDay] = useState(0);

  // Run simulation when config or treatment changes
  const output = useMemo<SimulationOutput | null>(() => {
    try {
      return runSimulation(config, treatment);
    } catch (error) {
      console.error('Simulation error:', error);
      return null;
    }
  }, [config, treatment]);

  // Current volume at current day - uses binary search for proper time point lookup
  const currentVolume = useMemo(() => {
    if (!output || output.timePoints.length === 0) return config.initialVolume;

    // Binary search to find the closest time point <= currentDay
    const timePoints = output.timePoints;
    let left = 0;
    let right = timePoints.length - 1;

    // Handle edge cases
    if (currentDay <= timePoints[0]) return output.volumes[0] ?? config.initialVolume;
    if (currentDay >= timePoints[right]) return output.volumes[right] ?? config.initialVolume;

    // Binary search for the largest time point <= currentDay
    while (left < right) {
      const mid = Math.ceil((left + right + 1) / 2);
      if (timePoints[mid] <= currentDay) {
        left = mid;
      } else {
        right = mid - 1;
      }
    }

    return output.volumes[left] ?? config.initialVolume;
  }, [output, currentDay, config.initialVolume]);

  // Phase label based on current position - uses valid PhaseLabel values
  const currentPhase = useMemo((): string => {
    const ratio = currentVolume / config.carryingCapacity;
    if (ratio < 0.01) return 'Lag Phase';
    if (ratio < 0.3) return 'Exponential Growth';
    if (ratio < 0.9) return 'Linear Growth';
    return 'Plateau';
  }, [currentVolume, config.carryingCapacity]);

  // Handlers
  const handlePlay = useCallback(() => setIsRunning(true), []);
  const handlePause = useCallback(() => setIsRunning(false), []);
  const handleReset = useCallback(() => {
    setIsRunning(false);
    setCurrentDay(0);
  }, []);
  const handlePlayPause = useCallback(() => {
    setIsRunning((prev) => !prev);
  }, []);

  const handleDayChange = useCallback((day: number) => {
    setCurrentDay(day);
  }, []);

  const handleConfigChange = useCallback((newConfig: SimulationConfig) => {
    setConfig(newConfig);
  }, []);

  const handleTreatmentChange = useCallback((newTreatment: TreatmentConfig) => {
    setTreatment(newTreatment);
  }, []);

  // Ref to track animation frame and starting values
  const animationRef = useRef<{
    frameId: number | null;
    startTime: number;
    startDay: number;
  }>({ frameId: null, startTime: 0, startDay: 0 });

  // Animation loop for playback - only depends on isRunning and totalDays
  useEffect(() => {
    if (!isRunning) {
      // Clean up any existing animation when stopped
      if (animationRef.current.frameId !== null) {
        cancelAnimationFrame(animationRef.current.frameId);
        animationRef.current.frameId = null;
      }
      return;
    }

    const daysPerSecond = 10; // Playback speed
    animationRef.current.startTime = performance.now();
    animationRef.current.startDay = currentDay;

    const animate = (now: number) => {
      const elapsed = (now - animationRef.current.startTime) / 1000;
      const newDay = animationRef.current.startDay + elapsed * daysPerSecond;

      if (newDay >= config.totalDays) {
        setCurrentDay(config.totalDays);
        setIsRunning(false);
        animationRef.current.frameId = null;
        return;
      }

      setCurrentDay(newDay);
      animationRef.current.frameId = requestAnimationFrame(animate);
    };

    animationRef.current.frameId = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current.frameId !== null) {
        cancelAnimationFrame(animationRef.current.frameId);
        animationRef.current.frameId = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, config.totalDays]); // Intentionally exclude currentDay to prevent multiple loops

  // State for math explainer expansion
  const [isExplainerExpanded, setIsExplainerExpanded] = useState(false);

  // Treatment start day for chart visualization
  const treatmentStartDay = treatment.type !== 'none' ? treatment.startDay : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Header />
      <DisclaimerBanner />

      <main className="flex-1 p-4 lg:p-6">
        {/* Stats row */}
        <div className="mb-4">
          <StatsDisplay
            currentVolume={currentVolume}
            doublingTime={output?.doublingTime ?? 0}
            phaseLabel={currentPhase}
            currentDay={currentDay}
          />
        </div>

        {/* Main grid layout */}
        <div className="grid gap-4 lg:gap-6 lg:grid-cols-[300px_1fr_400px] lg:grid-rows-[1fr_auto_auto]">
          {/* Controls Sidebar - Left */}
          <aside className="lg:row-span-2 order-3 lg:order-1">
            <div className="onc-card h-full overflow-y-auto max-h-[calc(100vh-280px)] no-scrollbar">
              <h2 className="onc-heading mb-4 flex items-center gap-2">
                <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                Parameters
              </h2>
              <SimulatorPanel
                config={config}
                treatment={treatment}
                onConfigChange={handleConfigChange}
                onTreatmentChange={handleTreatmentChange}
              />
            </div>
          </aside>

          {/* 3D Visualization - Center */}
          <div className="order-1 lg:order-2 min-h-[350px] lg:min-h-[400px]">
            <div className="onc-card onc-glow h-full p-0 overflow-hidden">
              <TumorVisualization3D
                volume={currentVolume}
                maxVolume={config.carryingCapacity}
                isRunning={isRunning}
              />
            </div>
          </div>

          {/* Growth Chart - Right */}
          <aside className="order-4 lg:order-3 lg:row-span-2">
            <div className="onc-card h-full min-h-[300px]">
              <h2 className="onc-heading mb-4 flex items-center gap-2">
                <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                </svg>
                Growth Curve
              </h2>
              <div className="h-[calc(100%-3rem)]">
                <GrowthCurveChart
                  output={output}
                  currentDay={currentDay}
                  carryingCapacity={config.carryingCapacity}
                  treatmentStartDay={treatmentStartDay}
                />
              </div>
            </div>
          </aside>

          {/* Timeline Slider - Below visualization */}
          <div className="order-2 lg:order-4 lg:col-start-2">
            <div className="onc-card">
              <div className="flex items-center gap-4">
                {/* Play/Pause controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleReset}
                    className="onc-btn-ghost p-2"
                    title="Reset"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </button>
                  {isRunning ? (
                    <button
                      onClick={handlePause}
                      className="onc-btn-primary p-2"
                      title="Pause"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </button>
                  ) : (
                    <button
                      onClick={handlePlay}
                      className="onc-btn-primary p-2"
                      title="Play"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Timeline */}
                <div className="flex-1">
                  <TimelineSlider
                    currentDay={Math.round(currentDay)}
                    totalDays={config.totalDays}
                    isRunning={isRunning}
                    onDayChange={handleDayChange}
                    onPlayPause={handlePlayPause}
                    onReset={handleReset}
                  />
                </div>

                {/* Day display */}
                <div className="text-sm font-mono text-slate-400 min-w-[80px] text-right">
                  {formatDay(currentDay)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Math Explainer - Bottom */}
        <div className="mt-4 lg:mt-6">
          <div className="onc-card">
            <button
              onClick={() => setIsExplainerExpanded(!isExplainerExpanded)}
              className="flex w-full items-center justify-between text-left"
            >
              <h2 className="onc-heading flex items-center gap-2">
                <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                Mathematical Model
              </h2>
              <svg
                className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${isExplainerExpanded ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isExplainerExpanded && (
              <div className="mt-4 border-t border-surface-border pt-4">
                <MathExplainer modelType={config.modelType} />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
