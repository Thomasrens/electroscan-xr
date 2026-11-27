import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const CATEGORY_COLORS = {
  smartphone: '#22d3ee',
  laptop: '#38bdf8',
  headphones: '#34d399',
  microcontroller: '#fbbf24',
  smartwatch: '#a78bfa',
  unknown: '#38bdf8',
};

/**
 * Animated procedural fallback 3D object rendered whenever a .glb model
 * is unavailable, fails to load, or when the user toggles the fallback mesh.
 */
export default function ProceduralModel({
  modelId = 'unknown',
  exploded = false,
  wireframe = false,
  scale = 1,
}) {
  const groupRef = useRef();
  const partsRef = useRef([]);
  const progressRef = useRef(0);

  const accent = CATEGORY_COLORS[modelId] || CATEGORY_COLORS.unknown;

  const partSpecs = useMemo(() => {
    switch (modelId) {
      case 'smartphone':
        return [
          { size: [0.82, 1.66, 0.08], pos: [0, 0, 0], explode: [0, 0, -0.35], color: '#1e293b', metal: 0.85, rough: 0.28 },
          { size: [0.75, 1.56, 0.015], pos: [0, 0, 0.055], explode: [0, 0, 0.55], color: '#082f49', emissive: accent, emissiveIntensity: 0.35 },
          { size: [0.58, 1.04, 0.04], pos: [0, -0.06, 0], explode: [0, -0.2, 0.2], color: '#10b981', metal: 0.3, rough: 0.5 },
          { size: [0.28, 0.32, 0.03], pos: [-0.2, 0.56, -0.06], explode: [-0.28, 0.28, -0.55], color: '#0f172a', metal: 0.9, rough: 0.2 },
        ];
      case 'laptop':
        return [
          { size: [1.95, 0.08, 1.32], pos: [0, -0.32, 0.1], explode: [0, -0.45, 0.25], color: '#334155', metal: 0.85, rough: 0.25 },
          { size: [1.65, 0.02, 0.58], pos: [0, -0.27, -0.08], explode: [0, -0.1, 0.15], color: '#0f172a', emissive: accent, emissiveIntensity: 0.18 },
          { size: [1.95, 1.24, 0.06], pos: [0, 0.28, -0.56], rot: [-0.2, 0, 0], explode: [0, 0.48, -0.38], color: '#1e293b', metal: 0.88, rough: 0.25 },
          { size: [1.82, 1.12, 0.02], pos: [0, 0.28, -0.52], rot: [-0.2, 0, 0], explode: [0, 0.62, -0.12], color: '#082f49', emissive: accent, emissiveIntensity: 0.38 },
        ];
      case 'headphones':
        return [
          { size: [1.22, 0.12, 0.2], pos: [0, 0.72, 0], explode: [0, 0.52, 0], color: '#1e293b', metal: 0.5, rough: 0.45 },
          { size: [0.24, 0.68, 0.68], pos: [-0.7, -0.08, 0], explode: [-0.55, -0.12, 0], color: '#0f172a', metal: 0.75, rough: 0.3 },
          { size: [0.24, 0.68, 0.68], pos: [0.7, -0.08, 0], explode: [0.55, -0.12, 0], color: '#0f172a', metal: 0.75, rough: 0.3 },
          { size: [0.06, 0.4, 0.4], pos: [-0.84, -0.08, 0], explode: [-0.85, -0.12, 0], color: accent, emissive: accent, emissiveIntensity: 0.5 },
          { size: [0.06, 0.4, 0.4], pos: [0.84, -0.08, 0], explode: [0.85, -0.12, 0], color: accent, emissive: accent, emissiveIntensity: 0.5 },
        ];
      case 'microcontroller':
        return [
          { size: [1.56, 0.06, 0.92], pos: [0, 0, 0], explode: [0, -0.25, 0], color: '#065f46', metal: 0.25, rough: 0.45 },
          { size: [0.42, 0.09, 0.42], pos: [-0.08, 0.075, 0], explode: [-0.08, 0.5, 0], color: '#0f172a', metal: 0.45, rough: 0.3 },
          { size: [0.34, 0.1, 0.44], pos: [0.46, 0.08, 0], explode: [0.55, 0.42, 0], color: '#cbd5e1', metal: 0.92, rough: 0.2 },
          { size: [1.14, 0.16, 0.09], pos: [0.04, -0.05, -0.36], explode: [0, -0.38, -0.42], color: '#fbbf24', metal: 0.92, rough: 0.2 },
          { size: [1.14, 0.16, 0.09], pos: [0.04, -0.05, 0.36], explode: [0, -0.38, 0.42], color: '#fbbf24', metal: 0.92, rough: 0.2 },
        ];
      case 'smartwatch':
        return [
          { size: [0.82, 0.96, 0.22], pos: [0, 0, 0], explode: [0, 0, 0], color: '#334155', metal: 0.9, rough: 0.22 },
          { size: [0.7, 0.84, 0.03], pos: [0, 0, 0.12], explode: [0, 0, 0.45], color: '#082f49', emissive: accent, emissiveIntensity: 0.45 },
          { size: [0.54, 0.72, 0.08], pos: [0, 0.82, -0.02], explode: [0, 1.15, -0.15], color: '#1e293b', metal: 0.15, rough: 0.8 },
          { size: [0.54, 0.72, 0.08], pos: [0, -0.82, -0.02], explode: [0, -1.15, -0.15], color: '#1e293b', metal: 0.15, rough: 0.8 },
          { size: [0.12, 0.18, 0.12], pos: [0.46, 0.16, 0], explode: [0.75, 0.16, 0], color: '#f97316', metal: 0.9, rough: 0.2 },
        ];
      default:
        return [
          { size: [1.1, 0.72, 1.1], pos: [0, 0, 0], explode: [0, -0.15, 0], color: '#1e293b', metal: 0.75, rough: 0.3 },
          { size: [0.78, 0.14, 0.78], pos: [0, 0.42, 0], explode: [0, 0.68, 0], color: '#082f49', emissive: accent, emissiveIntensity: 0.45 },
          { size: [0.35, 0.35, 0.35], pos: [0, 0.15, 0], explode: [0, 0.32, 0.42], color: accent, emissive: accent, emissiveIntensity: 0.35 },
        ];
    }
  }, [modelId, accent]);

  useFrame((_, delta) => {
    const target = exploded ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, Math.min(1, delta * 6));

    partsRef.current.forEach((mesh, idx) => {
      const spec = partSpecs[idx];
      if (!mesh || !spec) return;
      mesh.position.set(
        spec.pos[0] + spec.explode[0] * progressRef.current,
        spec.pos[1] + spec.explode[1] * progressRef.current,
        spec.pos[2] + spec.explode[2] * progressRef.current
      );
    });
  });

  return (
    <group ref={groupRef} scale={scale} name="ProceduralFallbackRoot">
      {partSpecs.map((spec, idx) => (
        <mesh
          key={`${modelId}-part-${idx}`}
          ref={(el) => {
            partsRef.current[idx] = el;
          }}
          position={spec.pos}
          rotation={spec.rot || [0, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={spec.size} />
          <meshStandardMaterial
            color={spec.color}
            metalness={spec.metal ?? 0.5}
            roughness={spec.rough ?? 0.35}
            emissive={spec.emissive || '#000000'}
            emissiveIntensity={spec.emissiveIntensity ?? 0}
            wireframe={wireframe}
          />
        </mesh>
      ))}
    </group>
  );
}
