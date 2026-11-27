import React, { useEffect, useState } from 'react';
import TopHudBar from './components/TopHudBar.jsx';
import ScannerView from './components/ScannerView.jsx';
import InspectionCanvas from './components/InspectionCanvas.jsx';
import SpecsDrawer from './components/SpecsDrawer.jsx';
import HistoryDrawer from './components/HistoryDrawer.jsx';
import ApiSettingsModal from './components/ApiSettingsModal.jsx';
import { createSampleScanRecord } from './data/modelsCatalog.js';

const HISTORY_STORAGE_KEY = 'electroscan_xr_history_v1';
const MAX_HISTORY_ITEMS = 25;

function loadSavedHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [history, setHistory] = useState(() => loadSavedHistory());
  const [activeItem, setActiveItem] = useState(() => {
    const saved = loadSavedHistory();
    return saved[0] || createSampleScanRecord('microcontroller');
  });
  const [activeMode, setActiveMode] = useState('scanner'); // 'scanner' | 'viewer' | 'ar' | 'vr'
  const [exploded, setExploded] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [forceProcedural, setForceProcedural] = useState(false);
  const [modelStatus, setModelStatus] = useState('glb');

  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiOverrides, setApiOverrides] = useState({
    provider: import.meta.env.VITE_VISION_PROVIDER || 'mock',
    geminiApiKey: '',
    openaiApiKey: '',
  });

  useEffect(() => {
    try {
      // Avoid blowing localStorage quota with giant base64 thumbnails
      const compact = history.slice(0, MAX_HISTORY_ITEMS).map((entry) => ({
        ...entry,
        thumbnailUrl:
          entry.thumbnailUrl && entry.thumbnailUrl.length > 140_000
            ? null
            : entry.thumbnailUrl,
      }));
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [history]);

  const handleScanComplete = (result) => {
    setActiveItem(result);
    setHistory((prev) => [result, ...prev.filter((i) => i.id !== result.id)].slice(0, MAX_HISTORY_ITEMS));
    setExploded(false);
    setActiveMode('viewer');
  };

  const handleSelectHistoryItem = (item) => {
    setActiveItem(item);
    if (activeMode === 'scanner') {
      setActiveMode('viewer');
    }
  };

  const handleDeleteHistoryItem = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05080f] text-slate-100 select-none">
      <TopHudBar
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        apiOverrides={apiOverrides}
      />

      <main className="w-full h-full">
        {activeMode === 'scanner' ? (
          <ScannerView
            apiOverrides={apiOverrides}
            onScanComplete={handleScanComplete}
            hasActiveItem={Boolean(activeItem)}
            onViewExisting={() => setActiveMode('viewer')}
          />
        ) : (
          <>
            <InspectionCanvas
              mode={activeMode}
              item={activeItem}
              exploded={exploded}
              onToggleExploded={() => setExploded((v) => !v)}
              wireframe={wireframe}
              onToggleWireframe={() => setWireframe((v) => !v)}
              forceProcedural={forceProcedural}
              onModelStatus={setModelStatus}
            />
            <SpecsDrawer
              item={activeItem}
              modelStatus={modelStatus}
              forceProcedural={forceProcedural}
              onToggleProcedural={() => setForceProcedural((v) => !v)}
              activeMode={activeMode}
              onSwitchMode={setActiveMode}
            />
          </>
        )}
      </main>

      <HistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        activeItemId={activeItem?.id}
        onSelectItem={handleSelectHistoryItem}
        onDeleteItem={handleDeleteHistoryItem}
        onClearAll={handleClearHistory}
      />

      <ApiSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        value={apiOverrides}
        onSave={setApiOverrides}
      />
    </div>
  );
}
