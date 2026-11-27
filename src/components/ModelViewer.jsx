import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import ProceduralModel from './ProceduralModel.jsx';

/**
 * Error boundary that catches GLTF load/parse failures and triggers procedural fallback.
 */
class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    if (this.props.onError) {
      this.props.onError();
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Loads a .glb asset via @react-three/drei's useGLTF, clones meshes & materials
 * per instance, and supports animated Exploded View + Wireframe mode.
 */
function GltfModel({ url, exploded = false, wireframe = false, scale = 1, onReady }) {
  const { scene } = useGLTF(url);
  const progressRef = useRef(0);

  const { clonedScene, partTargets } = useMemo(() => {
    const clone = scene.clone(true);

    // Center the whole cloned assembly at origin
    const wholeBox = new THREE.Box3().setFromObject(clone);
    const wholeCenter = new THREE.Vector3();
    wholeBox.getCenter(wholeCenter);

    const targets = [];
    let meshIndex = 0;

    clone.traverse((child) => {
      if (child.isMesh) {
        if (child.material) {
          child.material = child.material.clone();
        }
        child.castShadow = true;
        child.receiveShadow = true;

        const meshBox = new THREE.Box3().setFromObject(child);
        const meshCenter = new THREE.Vector3();
        meshBox.getCenter(meshCenter);

        const dir = meshCenter.clone().sub(wholeCenter);
        if (dir.lengthSq() < 0.002) {
          // Deterministic spread for concentric parts
          const angle = (meshIndex * Math.PI * 2) / 5;
          dir.set(Math.cos(angle) * 0.25, 0.35 + meshIndex * 0.08, Math.sin(angle) * 0.25);
        } else {
          dir.normalize().multiplyScalar(0.55);
        }

        targets.push({
          object: child,
          basePos: child.position.clone(),
          explodeOffset: dir,
        });
        meshIndex += 1;
      }
    });

    return { clonedScene: clone, partTargets: targets };
  }, [scene]);

  useEffect(() => {
    clonedScene.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          m.wireframe = wireframe;
          m.needsUpdate = true;
        });
      }
    });
  }, [clonedScene, wireframe]);

  useEffect(() => {
    if (onReady) onReady();
  }, [onReady]);

  useFrame((_, delta) => {
    const target = exploded ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, Math.min(1, delta * 6));
    for (const item of partTargets) {
      item.object.position.set(
        item.basePos.x + item.explodeOffset.x * progressRef.current,
        item.basePos.y + item.explodeOffset.y * progressRef.current,
        item.basePos.z + item.explodeOffset.z * progressRef.current
      );
    }
  });

  return <primitive object={clonedScene} scale={scale} />;
}

/**
 * Unified 3D electronics renderer with automatic procedural fallback when a .glb
 * file is missing, fails to load, or the user requests fallback mode.
 */
export default function ElectronicModel({
  modelId = 'unknown',
  modelUrl = null,
  scale = 1,
  exploded = false,
  wireframe = false,
  forceProcedural = false,
  onStatusChange,
}) {
  const [glbFailed, setGlbFailed] = useState(false);

  useEffect(() => {
    setGlbFailed(false);
  }, [modelUrl, modelId]);

  const shouldUseProcedural = forceProcedural || !modelUrl || glbFailed;

  useEffect(() => {
    if (onStatusChange) {
      onStatusChange(shouldUseProcedural ? 'fallback' : 'glb');
    }
  }, [shouldUseProcedural, onStatusChange]);

  const fallbackNode = (
    <ProceduralModel
      modelId={modelId}
      exploded={exploded}
      wireframe={wireframe}
      scale={scale}
    />
  );

  if (shouldUseProcedural) {
    return fallbackNode;
  }

  return (
    <ModelErrorBoundary
      resetKey={modelUrl}
      fallback={fallbackNode}
      onError={() => {
        setGlbFailed(true);
        if (onStatusChange) onStatusChange('fallback');
      }}
    >
      <Suspense fallback={fallbackNode}>
        <GltfModel
          url={modelUrl}
          exploded={exploded}
          wireframe={wireframe}
          scale={scale}
          onReady={() => {
            if (onStatusChange) onStatusChange('glb');
          }}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}
