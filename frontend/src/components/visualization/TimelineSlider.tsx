'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface TimelineSliderProps {
  currentDay: number;
  totalDays: number;
  isRunning: boolean;
  onDayChange: (day: number) => void;
  onPlayPause: () => void;
  onReset: () => void;
}

type PlaybackSpeed = 0.5 | 1 | 2 | 4;

const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 1, 2, 4];

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
    </svg>
  );
}

function ResetIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export default function TimelineSlider({
  currentDay,
  totalDays,
  isRunning,
  onDayChange,
  onPlayPause,
  onReset,
}: TimelineSliderProps) {
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  const progress = totalDays > 0 ? (currentDay / totalDays) * 100 : 0;

  const handleSliderChange = useCallback(
    (clientX: number) => {
      if (!sliderRef.current) return;

      const rect = sliderRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      const newDay = Math.round(percentage * totalDays);
      onDayChange(newDay);
    },
    [totalDays, onDayChange]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      setIsDragging(true);
      handleSliderChange(e.clientX);
    },
    [handleSliderChange]
  );

  // Use a ref so the mousemove handler always sees the latest callback
  // without needing to re-subscribe the window listeners mid-drag.
  const sliderChangeFnRef = useRef(handleSliderChange);
  sliderChangeFnRef.current = handleSliderChange;

  useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => {
      sliderChangeFnRef.current(e.clientX);
    };
    const onMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const step = e.shiftKey ? 10 : 1;
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          onDayChange(Math.max(0, currentDay - step));
          break;
        case 'ArrowRight':
          e.preventDefault();
          onDayChange(Math.min(totalDays, currentDay + step));
          break;
        case ' ':
          e.preventDefault();
          onPlayPause();
          break;
        case 'Home':
          e.preventDefault();
          onDayChange(0);
          break;
        case 'End':
          e.preventDefault();
          onDayChange(totalDays);
          break;
      }
    },
    [currentDay, totalDays, onDayChange, onPlayPause]
  );

  const cycleSpeed = useCallback(() => {
    const currentIndex = SPEED_OPTIONS.indexOf(speed);
    const nextIndex = (currentIndex + 1) % SPEED_OPTIONS.length;
    setSpeed(SPEED_OPTIONS[nextIndex]);
  }, [speed]);

  return (
    <div className="w-full bg-slate-900 rounded-xl p-4">
      {/* Day indicator */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-400 text-sm font-medium">
          Day {currentDay} / {totalDays}
        </span>
        <button
          onClick={cycleSpeed}
          className="px-2 py-1 text-xs font-medium text-teal-400 bg-slate-800 rounded hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900"
          aria-label={`Playback speed: ${speed}x. Click to change.`}
        >
          {speed}x
        </button>
      </div>

      {/* Custom slider track */}
      <div
        ref={sliderRef}
        className="relative h-2 bg-slate-700 rounded-full cursor-pointer group"
        onMouseDown={handleMouseDown}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="slider"
        aria-label="Simulation timeline"
        aria-valuenow={currentDay}
        aria-valuemin={0}
        aria-valuemax={totalDays}
      >
        {/* Filled portion */}
        <div
          className="absolute top-0 left-0 h-full bg-teal-500 rounded-full transition-all duration-75"
          style={{ width: `${progress}%` }}
        />

        {/* Thumb */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 bg-teal-400 rounded-full shadow-lg border-2 border-slate-900 transition-transform group-hover:scale-110 group-focus:scale-110 group-focus:ring-2 group-focus:ring-teal-500"
          style={{ left: `${progress}%` }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 mt-4">
        {/* Reset button */}
        <button
          onClick={onReset}
          className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900"
          aria-label="Reset simulation"
        >
          <ResetIcon className="w-5 h-5" />
        </button>

        {/* Play/Pause button */}
        <button
          onClick={onPlayPause}
          className="p-3 text-white bg-teal-600 hover:bg-teal-500 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900"
          aria-label={isRunning ? 'Pause simulation' : 'Play simulation'}
        >
          {isRunning ? (
            <PauseIcon className="w-6 h-6" />
          ) : (
            <PlayIcon className="w-6 h-6" />
          )}
        </button>

        {/* Speed indicator (visual only, cycle via top button) */}
        <div className="w-12 text-center">
          <span className="text-slate-500 text-xs">Speed</span>
        </div>
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="mt-3 text-center">
        <p className="text-slate-600 text-xs">
          Arrow keys to scrub, Space to play/pause
        </p>
      </div>
    </div>
  );
}
