'use client';

import { useEffect, useRef, useCallback } from 'react';

/**
 * Generic requestAnimationFrame hook for smooth animations.
 * Handles cleanup on unmount and pausing when isActive is false.
 *
 * @param callback - Function called on each animation frame with delta time in ms
 * @param isActive - Whether the animation loop should be running
 */
export function useAnimationFrame(
  callback: (deltaTime: number) => void,
  isActive: boolean
): void {
  const requestRef = useRef<number | null>(null);
  const previousTimeRef = useRef<number | null>(null);
  const callbackRef = useRef(callback);

  // Keep callback ref updated to avoid stale closures
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const animate = useCallback((time: number) => {
    if (previousTimeRef.current !== null) {
      const deltaTime = time - previousTimeRef.current;
      callbackRef.current(deltaTime);
    }
    previousTimeRef.current = time;
    requestRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    if (isActive) {
      previousTimeRef.current = null;
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
      previousTimeRef.current = null;
    }

    return () => {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isActive, animate]);
}

export default useAnimationFrame;
