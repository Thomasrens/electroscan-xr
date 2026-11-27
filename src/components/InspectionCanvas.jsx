import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Float,
  Grid,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import {
  XR,
  IfInSessionMode,
  XRDomOverlay,
  createXRStore,
  useXR,
  useXRHitTest,
} from '@react-three/xr';
import * as THREE from 'three';
import {
  Expand,
  Grid3x3,
  RotateCcw,
  Glasses,
  Scan,
  MapPin,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import ElectronicModel from './ModelViewer.jsx';
import { getCatalogModelById } from '../data/modelsCatalog.js';

const xrStore = createXRStore({
  hitTest: true,
  domOverlay: true,
});

/**
 * Generates a high-contrast CanvasTexture for floating VR spec cards so cards
 * render cleanly inside WebXR headsets and offline browsers without external fonts.
 */
function createSpecCardTexture(title, lines, accent = '#22d3ee') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');

  // Panel background
  ctx.fillStyle = '#081224';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top glow bar
  const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
  grad.addColorStop(0, accent);
  grad.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, 8);

  // Border
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

  // Title
  ctx.fillStyle = accent;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(title.toUpperCase(), 26, 54);

  // Divider
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 72);
  ctx.lineTo(canvas.width - 26, 72);
  ctx.stroke();

  // Spec lines
  ctx.font = '21px sans-serif';
  lines.slice(0, 5).forEach((line, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#e2e8f0' : '#94a3b8';
    const clipped = line.length > 44 ? `${line.slice(0, 41)}...` : line;
    ctx.fillText(clipped, 26, 114 + idx * 38);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function FloatingSpecCard({ position, rotation, title, lines, accent }) {
  const texture = useMemo(
    () => createSpecCardTexture(title, lines, accent),
    [title, lines, accent]
  );

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <Float speed={1.6} rotationIntensity={0.06} floatIntensity={0.18}>
      <mesh position={position} rotation={rotation}>
        <planeGeometry args={[1.65, 0.96]} />
        <meshBasicMaterial map={texture} transparent opacity={0.94} side={THREE.DoubleSide} />
      </mesh>
    </Float>
  );
}

/**
 * Sci-fi VR Inspection Room with holographic pedestal and floating 3D spec panels.
 */
function VrInspectionRoom({ item, modelEntry, exploded, wireframe, forceProcedural, onModelStatus }) {
  const ringRef = useRef();
  const accent = modelEntry?.accentColor || '#22d3ee';

  const specPairs = useMemo(
    () => Object.entries(item?.key_specs || {}).map(([k, v]) => `${k.replaceAll('_', ' ')}: ${v}`),
    [item]
  );
  const powerLines = useMemo(() => {
    const ports = item?.power_ports?.ports || [];
    return [
      `Power: ${item?.power_ports?.estimated_power || 'Standard DC'}`,
      ...ports.map((p) => `Port: ${p}`),
    ];
  }, [item]);
  const identityLines = useMemo(
    () => [
      `Name: ${item?.name || 'Hardware Unit'}`,
      `Category: ${item?.category || 'Electronics'}`,
      `OEM Guess: ${item?.brand_guess || 'Unknown'}`,
      `Model ID: ${item?.matched_model_id || 'procedural'}`,
    ],
    [item]
  );

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.45;
    }
  });

  return (
    <group>
      {/* Enclosed dark chamber backdrop */}
      <color attach="background" args={['#030712']} />
      <fog attach="fog" args={['#030712', 7, 22]} />

      {/* Pedestal base */}
      <group position={[0, -1.05, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[1.35, 1.65, 0.28, 48]} />
          <meshStandardMaterial color="#0b1324" metalness={0.85} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[1.1, 1.15, 0.06, 48]} />
          <meshStandardMaterial
            color="#0e2a47"
            emissive={accent}
            emissiveIntensity={0.45}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
        <mesh ref={ringRef} position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.18, 1.26, 48]} />
          <meshBasicMaterial color={accent} transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* VR Floor Grid */}
      <Grid
        position={[0, -1.2, 0]}
        args={[24, 24]}
        cellSize={0.6}
        cellThickness={0.7}
        cellColor="#134e4a"
        sectionSize={3}
        sectionThickness={1.2}
        sectionColor="#22d3ee"
        fadeDistance={18}
        fadeStrength={1.5}
      />

      {/* Floating Hero Model */}
      <Float speed={1.8} rotationIntensity={0.14} floatIntensity={0.22}>
        <group position={[0, 0.28, 0]}>
          <ElectronicModel
            modelId={item?.matched_model_id || 'unknown'}
            modelUrl={modelEntry?.modelUrl || null}
            scale={modelEntry?.defaultScale || 1}
            exploded={exploded}
            wireframe={wireframe}
            forceProcedural={forceProcedural}
            onStatusChange={onModelStatus}
          />
        </group>
      </Float>

      {/* Floating 3D Spec Cards */}
      <FloatingSpecCard
        position={[-2.25, 0.65, -0.55]}
        rotation={[0, 0.48, 0]}
        title="Device Identity"
        lines={identityLines}
        accent={accent}
      />
      <FloatingSpecCard
        position={[2.25, 0.65, -0.55]}
        rotation={[0, -0.48, 0]}
        title="Key Specifications"
        lines={specPairs}
        accent="#34d399"
      />
      <FloatingSpecCard
        position={[0, 1.78, -1.55]}
        rotation={[0.14, 0, 0]}
        title="Power & I/O Telemetry"
        lines={powerLines}
        accent="#fbbf24"
      />
    </group>
  );
}

/**
 * WebXR Hit-Test Reticle & Anchor controller (active only inside an immersive-ar session).
 */
function WebXRHitTestPlacer({ item, modelEntry, exploded, wireframe, forceProcedural, onModelStatus }) {
  const reticleRef = useRef();
  const latestHitPos = useRef(new THREE.Vector3(0, 0, -1.4));
  const [anchorPos, setAnchorPos] = useState(null);
  const matrixHelper = useMemo(() => new THREE.Matrix4(), []);

  useXRHitTest((results, getWorldMatrix) => {
    if (!results || results.length === 0) return;
    if (getWorldMatrix(matrixHelper, results[0])) {
      latestHitPos.current.setFromMatrixPosition(matrixHelper);
      if (reticleRef.current) {
        reticleRef.current.position.copy(latestHitPos.current);
        reticleRef.current.visible = true;
      }
    }
  }, 'viewer');

  const placeAtReticle = () => {
    setAnchorPos(latestHitPos.current.clone());
  };

  return (
    <>
      <mesh
        ref={reticleRef}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={placeAtReticle}
      >
        <ringGeometry args={[0.12, 0.17, 36]} />
        <meshBasicMaterial color="#22d3ee" side={THREE.DoubleSide} />
      </mesh>

      {anchorPos && (
        <group position={anchorPos}>
          <ElectronicModel
            modelId={item?.matched_model_id || 'unknown'}
            modelUrl={modelEntry?.modelUrl || null}
            scale={(modelEntry?.defaultScale || 1) * 0.28}
            exploded={exploded}
            wireframe={wireframe}
            forceProcedural={forceProcedural}
            onStatusChange={onModelStatus}
          />
        </group>
      )}

      <XRDomOverlay>
        <div className="fixed bottom-6 inset-x-4 flex justify-center gap-3 pointer-events-auto">
          <button
            type="button"
            onClick={placeAtReticle}
            className="px-5 py-3 rounded-2xl bg-cyan-500 text-slate-950 font-mono text-xs font-bold shadow-lg"
          >
            {anchorPos ? 'Reposition Model' : 'Anchor Model Here'}
          </button>
          <button
            type="button"
            onClick={() => xrStore.getState().session?.end()}
            className="px-4 py-3 rounded-2xl bg-slate-900/90 text-slate-100 border border-slate-600 font-mono text-xs"
          >
            Exit WebXR
          </button>
        </div>
      </XRDomOverlay>
    </>
  );
}

/**
 * Inner Three.js scene coordinating 3D Inspect, Passthrough AR, WebXR AR, and VR Room.
 */
function SceneContent({
  mode,
  item,
  modelEntry,
  exploded,
  wireframe,
  forceProcedural,
  onModelStatus,
  arPlacement,
  onArTapPlace,
  arScale,
  arRotationY,
  controlsRef,
}) {
  const session = useXR((s) => s.session);
  const inXrAr = Boolean(session && mode === 'ar');

  return (
    <>
      {/* Procedural studio reflections (zero external CDN dependency) */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          <Lightformer form="rect" intensity={2.5} position={[0, 4, 3]} scale={[6, 2, 1]} color="#bae6fd" />
          <Lightformer form="rect" intensity={1.8} position={[-4, 2, -2]} scale={[4, 3, 1]} color="#22d3ee" />
          <Lightformer form="rect" intensity={1.5} position={[4, 1, -2]} scale={[4, 3, 1]} color="#34d399" />
        </group>
      </Environment>

      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 6, 4]} intensity={1.45} castShadow />
      <pointLight position={[-3, 2, -3]} intensity={0.9} color="#22d3ee" />

      {!session && (
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={1.1}
          maxDistance={8.5}
        />
      )}

      {/* Native WebXR AR Hit-Test Mode */}
      <IfInSessionMode allow="immersive-ar">
        <WebXRHitTestPlacer
          item={item}
          modelEntry={modelEntry}
          exploded={exploded}
          wireframe={wireframe}
          forceProcedural={forceProcedural}
          onModelStatus={onModelStatus}
        />
      </IfInSessionMode>

      {/* VR Inspection Room (works in both browser 3D VR mode and WebXR immersive-vr) */}
      {mode === 'vr' && (
        <VrInspectionRoom
          item={item}
          modelEntry={modelEntry}
          exploded={exploded}
          wireframe={wireframe}
          forceProcedural={forceProcedural}
          onModelStatus={onModelStatus}
        />
      )}

      {/* Standard 3D Inspection Mode */}
      {mode === 'viewer' && (
        <>
          <color attach="background" args={['#05080f']} />
          <Grid
            position={[0, -1.15, 0]}
            args={[14, 14]}
            cellSize={0.5}
            cellThickness={0.5}
            cellColor="#164e63"
            sectionSize={2}
            sectionThickness={1}
            sectionColor="#22d3ee"
            fadeDistance={10}
          />
          <ContactShadows
            position={[0, -1.14, 0]}
            opacity={0.5}
            scale={6}
            blur={2.2}
            far={3}
          />
          <group position={[0, 0.05, 0]}>
            <ElectronicModel
              modelId={item?.matched_model_id || 'unknown'}
              modelUrl={modelEntry?.modelUrl || null}
              scale={modelEntry?.defaultScale || 1}
              exploded={exploded}
              wireframe={wireframe}
              forceProcedural={forceProcedural}
              onStatusChange={onModelStatus}
            />
          </group>
        </>
      )}

      {/* Camera-Passthrough AR Fallback when WebXR AR session is not active */}
      {mode === 'ar' && !inXrAr && (
        <>
          {/* Virtual floor plane for tap-to-anchor placement */}
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.85, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onArTapPlace([e.point.x, -0.85, e.point.z]);
            }}
          >
            <planeGeometry args={[16, 16]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>

          {/* Placement Anchor Reticle */}
          <group position={arPlacement}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[0.42, 0.5, 40]} />
              <meshBasicMaterial color="#22d3ee" transparent opacity={0.85} side={THREE.DoubleSide} />
            </mesh>
            <group position={[0, 0.72 * arScale, 0]} rotation={[0, arRotationY, 0]}>
              <ElectronicModel
                modelId={item?.matched_model_id || 'unknown'}
                modelUrl={modelEntry?.modelUrl || null}
                scale={(modelEntry?.defaultScale || 1) * arScale}
                exploded={exploded}
                wireframe={wireframe}
                forceProcedural={forceProcedural}
                onStatusChange={onModelStatus}
              />
            </group>
          </group>
        </>
      )}
    </>
  );
}

/**
 * Interactive 3D, AR (WebXR Hit-Test + Camera Passthrough Fallback), and VR Inspection Room canvas.
 */
export default function InspectionCanvas({
  mode, // 'viewer' | 'ar' | 'vr'
  item,
  exploded,
  onToggleExploded,
  wireframe,
  onToggleWireframe,
  forceProcedural,
  onModelStatus,
}) {
  const controlsRef = useRef();
  const arVideoRef = useRef(null);
  const arStreamRef = useRef(null);

  const [xrSupport, setXrSupport] = useState({ ar: false, vr: false, checked: false });
  const [xrError, setXrError] = useState('');
  const [arCamStatus, setArCamStatus] = useState('idle'); // idle | active | error
  const [arPlacement, setArPlacement] = useState([0, -0.85, 0]);
  const [arScale, setArScale] = useState(0.95);
  const [arRotationY, setArRotationY] = useState(0.35);

  const modelEntry = getCatalogModelById(item?.matched_model_id);

  // Probe WebXR session support once
  useEffect(() => {
    let mounted = true;
    async function checkXR() {
      if (!navigator.xr || !navigator.xr.isSessionSupported) {
        if (mounted) setXrSupport({ ar: false, vr: false, checked: true });
        return;
      }
      try {
        const [ar, vr] = await Promise.all([
          navigator.xr.isSessionSupported('immersive-ar').catch(() => false),
          navigator.xr.isSessionSupported('immersive-vr').catch(() => false),
        ]);
        if (mounted) setXrSupport({ ar, vr, checked: true });
      } catch {
        if (mounted) setXrSupport({ ar: false, vr: false, checked: true });
      }
    }
    checkXR();
    return () => {
      mounted = false;
    };
  }, []);

  // Manage passthrough camera feed when in AR mode
  useEffect(() => {
    if (mode !== 'ar') {
      if (arStreamRef.current) {
        arStreamRef.current.getTracks().forEach((t) => t.stop());
        arStreamRef.current = null;
      }
      setArCamStatus('idle');
      return;
    }

    let cancelled = false;
    async function startArPassthrough() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setArCamStatus('error');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        arStreamRef.current = stream;
        if (arVideoRef.current) {
          arVideoRef.current.srcObject = stream;
          await arVideoRef.current.play().catch(() => {});
        }
        setArCamStatus('active');
      } catch {
        if (!cancelled) setArCamStatus('error');
      }
    }
    startArPassthrough();

    return () => {
      cancelled = true;
      if (arStreamRef.current) {
        arStreamRef.current.getTracks().forEach((t) => t.stop());
        arStreamRef.current = null;
      }
    };
  }, [mode]);

  const handleResetView = () => {
    setArPlacement([0, -0.85, 0]);
    setArScale(0.95);
    setArRotationY(0.35);
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const handleEnterWebXR = async (targetMode) => {
    setXrError('');
    try {
      if (targetMode === 'ar') {
        await xrStore.enterAR();
      } else {
        await xrStore.enterVR();
      }
    } catch (err) {
      setXrError(
        err?.message ||
          `Unable to launch WebXR ${targetMode.toUpperCase()} session on this device.`
      );
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#05080f]">
      {/* Camera Passthrough Backdrop for AR Mode */}
      {mode === 'ar' && (
        <video
          ref={arVideoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover ${
            arCamStatus === 'active' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
      {mode === 'ar' && arCamStatus !== 'active' && (
        <div className="absolute inset-0 hud-grid-bg bg-gradient-to-b from-slate-950 via-[#071426] to-slate-950" />
      )}

      {/* Three.js + WebXR Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [2.4, 1.5, 3.0], fov: 44 }}
        gl={{ alpha: true, antialias: true }}
        className="w-full h-full"
      >
        <XR store={xrStore}>
          <SceneContent
            mode={mode}
            item={item}
            modelEntry={modelEntry}
            exploded={exploded}
            wireframe={wireframe}
            forceProcedural={forceProcedural}
            onModelStatus={onModelStatus}
            arPlacement={arPlacement}
            onArTapPlace={setArPlacement}
            arScale={arScale}
            arRotationY={arRotationY}
            controlsRef={controlsRef}
          />
        </XR>
      </Canvas>

      {/* Mode Telemetry Badge (Top Left under TopHudBar) */}
      <div className="fixed top-20 left-3 z-20 flex flex-col gap-2 max-w-[calc(100vw-24px)] sm:max-w-sm">
        {mode === 'ar' && (
          <div className="hud-glass rounded-xl px-3 py-2 text-[11px] flex flex-col gap-1.5 border border-cyan-400/30">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {xrSupport.ar ? 'WebXR AR Ready' : 'AR Camera Passthrough Fallback'}
              </span>
              {xrSupport.ar && (
                <button
                  type="button"
                  onClick={() => handleEnterWebXR('ar')}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-mono font-semibold hover:brightness-110 transition"
                >
                  Start WebXR AR
                </button>
              )}
            </div>
            <p className="text-slate-300 leading-snug">
              {xrSupport.ar
                ? 'Tap "Start WebXR AR" for surface hit-testing, or tap the floor grid to anchor here.'
                : arCamStatus === 'active'
                ? 'WebXR unsupported here — camera passthrough active. Tap floor to anchor, drag to orbit.'
                : 'WebXR & camera unavailable — interactive spatial AR grid fallback active.'}
            </p>
            <div className="flex items-center gap-2 pt-0.5 text-[10px] font-mono text-slate-300">
              <SlidersHorizontal className="w-3 h-3 text-cyan-400 shrink-0" />
              <span>Scale</span>
              <input
                type="range"
                min="0.4"
                max="1.8"
                step="0.05"
                value={arScale}
                onChange={(e) => setArScale(parseFloat(e.target.value))}
                className="w-20 accent-cyan-400"
              />
              <span>Rot</span>
              <input
                type="range"
                min="-3.14"
                max="3.14"
                step="0.05"
                value={arRotationY}
                onChange={(e) => setArRotationY(parseFloat(e.target.value))}
                className="w-20 accent-cyan-400"
              />
            </div>
          </div>
        )}

        {mode === 'vr' && (
          <div className="hud-glass rounded-xl px-3 py-2 text-[11px] flex items-center justify-between gap-3 border border-emerald-400/30">
            <div>
              <div className="font-mono uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <Glasses className="w-3.5 h-3.5" />
                VR Inspection Bay
              </div>
              <div className="text-slate-300 mt-0.5">
                {xrSupport.vr
                  ? 'WebXR VR headset supported. Enter immersive mode or orbit floating cards.'
                  : 'Interactive 3D VR Room (WebXR headset not detected on this browser).'}
              </div>
            </div>
            {xrSupport.vr && (
              <button
                type="button"
                onClick={() => handleEnterWebXR('vr')}
                className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-mono font-semibold hover:brightness-110 transition"
              >
                Enter VR
              </button>
            )}
          </div>
        )}

        {xrError && (
          <div className="hud-glass rounded-xl px-3 py-2 text-[11px] text-rose-200 border border-rose-400/40 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{xrError}</span>
          </div>
        )}
      </div>

      {/* Bottom 3D Inspection Toolbar */}
      <div className="fixed bottom-4 left-3 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleExploded}
          className={`hud-glass px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-mono border transition ${
            exploded
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 shadow-hud'
              : 'border-slate-700 text-slate-300 hover:border-cyan-400/40'
          }`}
        >
          <Expand className="w-3.5 h-3.5" />
          <span>Explode</span>
        </button>

        <button
          type="button"
          onClick={onToggleWireframe}
          className={`hud-glass px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-mono border transition ${
            wireframe
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100 shadow-hud'
              : 'border-slate-700 text-slate-300 hover:border-emerald-400/40'
          }`}
        >
          <Grid3x3 className="w-3.5 h-3.5" />
          <span>Wireframe</span>
        </button>

        <button
          type="button"
          onClick={handleResetView}
          className="hud-glass px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-mono border border-slate-700 text-slate-300 hover:border-cyan-400/40 transition"
          title="Reset camera & anchor"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      {/* Subtle Orbit Hint in 3D Viewer */}
      {mode === 'viewer' && (
        <div className="pointer-events-none fixed bottom-5 right-4 lg:right-[400px] z-10 hidden sm:flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
          <Scan className="w-3 h-3 text-cyan-400/70" />
          Drag to Rotate · Pinch / Scroll to Zoom · Right-Drag to Pan
        </div>
      )}
    </div>
  );
}
