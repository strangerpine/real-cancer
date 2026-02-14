'use client';

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';

interface TumorVisualization3DProps {
  volume: number;
  maxVolume: number;
  isRunning: boolean;
}

/**
 * Calculate sphere radius from volume using V = (4/3)πr³
 * Solving for r: r = ∛(3V / 4π)
 */
function volumeToRadius(volume: number): number {
  if (volume <= 0) return 0.05; // Minimum visible radius
  return Math.cbrt((3 * volume) / (4 * Math.PI));
}

/**
 * Interpolate between emerald-500, amber-500, and red-500 based on ratio
 * 0.0 → emerald (#10b981)
 * 0.5 → amber (#f59e0b)
 * 1.0 → red (#ef4444)
 */
function getVolumeColor(ratio: number): THREE.Color {
  const clampedRatio = Math.max(0, Math.min(1, ratio));

  const emerald = new THREE.Color(0x10b981);
  const amber = new THREE.Color(0xf59e0b);
  const red = new THREE.Color(0xef4444);

  if (clampedRatio < 0.5) {
    return emerald.clone().lerp(amber, clampedRatio * 2);
  } else {
    return amber.clone().lerp(red, (clampedRatio - 0.5) * 2);
  }
}

/**
 * Simple 3D noise function for organic surface distortion
 */
function noise3D(x: number, y: number, z: number, time: number): number {
  const scale = 2.5;
  return (
    Math.sin(x * scale + time) * 0.3 +
    Math.sin(y * scale * 1.3 + time * 0.7) * 0.3 +
    Math.sin(z * scale * 0.9 + time * 1.2) * 0.3 +
    Math.sin((x + y + z) * scale * 0.5 + time * 0.5) * 0.1
  );
}

interface TumorMeshProps {
  volume: number;
  maxVolume: number;
  isRunning: boolean;
}

function TumorMesh({ volume, maxVolume, isRunning }: TumorMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometryRef = useRef<THREE.SphereGeometry>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);

  const animatedValues = useRef({
    radius: volumeToRadius(volume),
    breathScale: 1,
    time: 0,
  });

  const originalPositions = useMemo(() => {
    const geometry = new THREE.SphereGeometry(1, 64, 64);
    return geometry.attributes.position.array.slice();
  }, []);

  const targetRadius = volumeToRadius(volume);
  const volumeRatio = maxVolume > 0 ? volume / maxVolume : 0;
  const targetColor = getVolumeColor(volumeRatio);

  useFrame((_, delta) => {
    if (!meshRef.current || !geometryRef.current || !materialRef.current) return;

    const anim = animatedValues.current;

    // Smooth lerp radius
    anim.radius = THREE.MathUtils.lerp(anim.radius, targetRadius, delta * 3);

    // Breathing animation
    if (isRunning) {
      anim.time += delta;
      anim.breathScale = 1 + Math.sin(anim.time * 2) * 0.02;
    } else {
      anim.breathScale = THREE.MathUtils.lerp(anim.breathScale, 1, delta * 5);
    }

    const finalScale = anim.radius * anim.breathScale;
    meshRef.current.scale.setScalar(finalScale);

    // Surface distortion
    const positions = geometryRef.current.attributes.position.array as Float32Array;
    const distortionStrength = 0.08;

    for (let i = 0; i < positions.length; i += 3) {
      const ox = originalPositions[i];
      const oy = originalPositions[i + 1];
      const oz = originalPositions[i + 2];

      const noiseValue = noise3D(ox, oy, oz, anim.time * 0.5);
      const displacement = 1 + noiseValue * distortionStrength;

      positions[i] = ox * displacement;
      positions[i + 1] = oy * displacement;
      positions[i + 2] = oz * displacement;
    }

    geometryRef.current.attributes.position.needsUpdate = true;
    geometryRef.current.computeVertexNormals();

    materialRef.current.color.lerp(targetColor, delta * 3);
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry ref={geometryRef} args={[1, 64, 64]} />
      <meshStandardMaterial
        ref={materialRef}
        color={targetColor}
        roughness={0.4}
        metalness={0.1}
      />
      <Html
        position={[0, 1.5, 0]}
        center
        distanceFactor={10}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div className="px-3 py-1.5 bg-slate-800/90 backdrop-blur-sm rounded-lg border border-slate-700 whitespace-nowrap">
          <span className="text-slate-300 text-sm font-medium">
            {volume <= 0 ? (
              'No tumor'
            ) : volume < 1 ? (
              `${(volume * 1000).toFixed(1)} μm³`
            ) : volume < 1000 ? (
              `${volume.toFixed(1)} mm³`
            ) : (
              `${(volume / 1000).toFixed(2)} cm³`
            )}
          </span>
        </div>
      </Html>
    </mesh>
  );
}

function EmptyState() {
  return (
    <Html center>
      <div className="px-4 py-2 bg-slate-800/90 backdrop-blur-sm rounded-lg border border-slate-700">
        <span className="text-slate-400 text-sm">No tumor present</span>
      </div>
    </Html>
  );
}

export default function TumorVisualization3D({
  volume,
  maxVolume,
  isRunning,
}: TumorVisualization3DProps) {
  const showEmptyState = volume <= 0;

  return (
    <div className="w-full h-full min-h-[300px] bg-slate-900 rounded-xl overflow-hidden">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{ antialias: true }}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#0f172a']} />

        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 5, 5]} intensity={1} castShadow />
        <directionalLight position={[-3, -3, -3]} intensity={0.3} />

        {showEmptyState ? (
          <EmptyState />
        ) : (
          <TumorMesh volume={volume} maxVolume={maxVolume} isRunning={isRunning} />
        )}

        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={2}
          maxDistance={15}
          autoRotate={isRunning}
          autoRotateSpeed={0.5}
        />
      </Canvas>
    </div>
  );
}
