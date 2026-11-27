import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  ScanLine,
  Upload,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Loader2,
  Cpu,
} from 'lucide-react';
import { MODELS_CATALOG } from '../data/modelsCatalog.js';
import { analyzeElectronicFrame, getVisionConfig } from '../services/visionApi.js';

/**
 * Live rear-camera scanner view with sci-fi AR reticle, frame capture,
 * file upload fallback, and quick-test catalog presets.
 */
export default function ScannerView({
  apiOverrides,
  onScanComplete,
  onViewExisting,
  hasActiveItem,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [cameraState, setCameraState] = useState('initializing'); // initializing | active | error
  const [cameraError, setCameraError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [facingMode, setFacingMode] = useState('environment');

  const config = getVisionConfig(apiOverrides);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraState('initializing');
    setCameraError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('error');
      setCameraError(
        window.isSecureContext === false
          ? 'Camera access requires HTTPS or localhost. Use Upload Image or Quick Preset below.'
          : 'Camera API is unavailable in this browser. Use Upload Image or Quick Preset below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState('active');
    } catch (err) {
      setCameraState('error');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission denied. Allow camera access in browser settings or upload a device photo below.'
        );
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setCameraError(
          'No camera hardware detected. Upload an image or pick a quick preset to inspect 3D/AR/VR.'
        );
      } else {
        setCameraError(err?.message || 'Unable to start camera feed.');
      }
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const captureVideoFrame = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth) {
      return null;
    }
    const canvas = document.createElement('canvas');
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  };

  const runAnalysis = async (imageDataUrl, options = {}) => {
    setIsScanning(true);
    setScanError('');
    try {
      const result = await analyzeElectronicFrame(imageDataUrl, {
        configOverrides: apiOverrides,
        fallbackToMockOnError: false,
        ...options,
      });
      onScanComplete(result);
    } catch (err) {
      setScanError(err?.message || 'Failed to analyze frame.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanButton = async () => {
    const frameUrl = captureVideoFrame();
    if (!frameUrl && config.effectiveMode !== 'mock') {
      setScanError('Camera feed is not ready. Please allow camera access or upload an image.');
      return;
    }
    await runAnalysis(frameUrl);
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        runAnalysis(reader.result, { filenameHint: file.name });
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleFallbackWithMock = async () => {
    const frameUrl = captureVideoFrame();
    await runAnalysis(frameUrl, {
      configOverrides: { ...apiOverrides, provider: 'mock' },
    });
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#05080f] hud-grid-bg flex flex-col">
      {/* Live Camera Video */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
          cameraState === 'active' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Subtle Dark Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#05080f]/80 via-transparent to-[#05080f]/90" />

      {/* Center AR Targeting Reticle */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pt-16 pb-36">
        {cameraState === 'active' ? (
          <div className="relative w-64 h-64 sm:w-80 sm:h-80 max-w-[82vw] max-h-[42vh]">
            {/* Corner Brackets */}
            <span className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-400 rounded-tl-lg shadow-hud" />
            <span className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-cyan-400 rounded-tr-lg shadow-hud" />
            <span className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-cyan-400 rounded-bl-lg shadow-hud" />
            <span className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-400 rounded-br-lg shadow-hud" />

            {/* Crosshair */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-8 h-8 rounded-full border border-cyan-300/60 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              </div>
            </div>

            {/* Scanning Laser Bar */}
            <div
              className={`absolute inset-x-3 h-0.5 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_16px_#22d3ee] ${
                isScanning ? 'animate-scan-line opacity-100' : 'top-1/2 opacity-30'
              }`}
            />

            <div className="absolute -bottom-8 inset-x-0 text-center font-mono text-[11px] tracking-widest uppercase text-cyan-200/90">
              {isScanning ? 'ANALYZING HARDWARE SIGNATURE...' : 'ALIGN ELECTRONIC ITEM INSIDE RETICLE'}
            </div>
          </div>
        ) : (
          <div className="hud-glass max-w-md w-full rounded-2xl p-5 text-center space-y-3 border border-cyan-400/25">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
              {cameraState === 'initializing' ? (
                <Loader2 className="w-6 h-6 text-cyan-300 animate-spin" />
              ) : (
                <Camera className="w-6 h-6 text-amber-300" />
              )}
            </div>
            <h2 className="text-sm font-semibold text-slate-100">
              {cameraState === 'initializing' ? 'Initializing Rear Optical Sensor...' : 'Camera Feed Unavailable'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {cameraError || 'Requesting environment camera access for live AR object recognition.'}
            </p>
            {cameraState === 'error' && (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-cyan-200 border border-cyan-400/30"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Camera
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-xs font-mono text-cyan-100 border border-cyan-400/40"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                </button>
              </div>
            )}
          </div>
        )}

        {/* API Error Toast */}
        {scanError && (
          <div className="mt-10 hud-glass max-w-md w-full rounded-xl p-3 border border-rose-400/40 flex flex-col gap-2">
            <div className="flex items-start gap-2 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScanError('')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono text-slate-300 hover:bg-slate-800"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleFallbackWithMock}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30"
              >
                Run Mock Scan Instead
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Scanner Control Deck */}
      <div className="fixed bottom-4 inset-x-3 z-20 flex flex-col items-center gap-2.5 pointer-events-none">
        {/* Quick Sample Presets Strip */}
        <div className="pointer-events-auto hud-glass rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 max-w-full overflow-x-auto">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1.5 shrink-0">
            Quick Demo:
          </span>
          {MODELS_CATALOG.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isScanning}
              onClick={() =>
                runAnalysis(null, {
                  hintModelId: preset.id,
                  configOverrides: { ...apiOverrides, provider: 'mock' },
                  mockDelayMs: 320,
                })
              }
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900/80 hover:bg-cyan-500/20 border border-slate-700/80 hover:border-cyan-400/50 text-[11px] font-mono text-slate-200 transition disabled:opacity-50"
            >
              <Cpu className="w-3 h-3 text-cyan-400" />
              {preset.label.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* Main Action Row */}
        <div className="pointer-events-auto flex items-center justify-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isScanning}
            className="hud-glass px-3.5 py-3 rounded-2xl flex items-center gap-2 text-xs font-mono text-slate-200 hover:border-cyan-400/50 transition disabled:opacity-50"
            title="Upload an image to scan"
          >
            <Upload className="w-4 h-4 text-cyan-300" />
            <span className="hidden sm:inline">Upload</span>
          </button>

          <button
            type="button"
            onClick={handleScanButton}
            disabled={isScanning}
            className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 font-semibold text-sm flex items-center gap-2 shadow-hud-strong hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <ScanLine className="w-4 h-4" />
                Scan Item
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="hud-glass px-3.5 py-3 rounded-2xl flex items-center gap-2 text-xs font-mono text-slate-200 hover:border-cyan-400/50 transition"
            title="Switch Camera"
          >
            <RefreshCw className="w-4 h-4 text-cyan-300" />
            <span className="hidden sm:inline">Flip</span>
          </button>

          {hasActiveItem && (
            <button
              type="button"
              onClick={onViewExisting}
              className="hud-glass px-3.5 py-3 rounded-2xl flex items-center gap-1.5 text-xs font-mono text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/15 transition"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">3D View</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
