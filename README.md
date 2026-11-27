# ElectroScan XR

A responsive, mobile-first WebXR / 3D electronics inspection application built with **React (Vite)**, **Tailwind CSS**, **Three.js / React Three Fiber**, **`@react-three/drei`**, and **`@react-three/xr`**.

Scan electronic hardware through your device camera (or upload a photo / run quick presets), identify it via **Gemini Vision** or **OpenAI Vision** (with a built-in offline **Mock Mode**), and inspect an interactive `.glb` 3D model in **3D Inspect**, **AR Hit-Test / Camera Passthrough**, or an immersive **VR Inspection Room**.

## Features

- **Live Camera Scanner (`src/components/ScannerView.jsx`)**
  - Uses rear camera (`facingMode: "environment"`) with an AR targeting reticle and animated scan beam.
  - Captures JPEG frames and returns structured telemetry JSON:
    `{ name, category, brand_guess, key_specs, power_ports, description, matched_model_id }`.
  - Graceful fallbacks for denied permissions, non-HTTPS contexts, or desktop machines without cameras (photo upload + quick catalog presets).
- **Interactive 3D Model Viewer (`src/components/ModelViewer.jsx`, `src/components/ProceduralModel.jsx`)**
  - Renders multi-part `.glb` models from `/public/models/` (`smartphone.glb`, `laptop.glb`, `headphones.glb`, `microcontroller.glb`, `smartwatch.glb`).
  - Automatically falls back to a multi-part procedural 3D mesh if a `.glb` asset is missing or fails to load.
  - Touch/mouse rotate, zoom, pan (`OrbitControls`), **Exploded View** animation, and **Wireframe** mode.
- **AR & VR Modes (`src/components/InspectionCanvas.jsx`)**
  - **AR Mode:** Native WebXR `immersive-ar` surface hit-testing (`useXRHitTest` + `<XRDomOverlay>`) when supported, plus automatic **Camera-Passthrough AR Fallback** (live camera feed behind a transparent WebGL canvas with tap-to-anchor floor reticle, scale, and rotation controls).
  - **VR Mode:** Immersive sci-fi **VR Inspection Bay** with holographic pedestal, rotating energy ring, grid floor, and 3D floating spec cards (supports both browser orbit inspection and WebXR `immersive-vr` headsets).
- **HUD Telemetry & History (`src/components/SpecsDrawer.jsx`, `src/components/HistoryDrawer.jsx`)**
  - Glassmorphic bottom/side drawer for hardware specs, estimated power/ports, and mesh mode toggle.
  - Persistent `localStorage` **Scan History** drawer to revisit prior scans.

## Folder Structure

```text
electroscan-xr/
├── public/models/             # Built-in .glb assets (smartphone, laptop, headphones, microcontroller, smartwatch)
├── scripts/
│   └── generate_glb_models.py # Optional script to regenerate procedural .glb assets
├── src/
│   ├── components/
│   │   ├── ApiSettingsModal.jsx
│   │   ├── HistoryDrawer.jsx
│   │   ├── InspectionCanvas.jsx
│   │   ├── ModelViewer.jsx
│   │   ├── ProceduralModel.jsx
│   │   ├── ScannerView.jsx
│   │   ├── SpecsDrawer.jsx
│   │   └── TopHudBar.jsx
│   ├── data/
│   │   └── modelsCatalog.js
│   ├── services/
│   │   ├── visionApi.js
│   │   └── visionApi.test.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
└── package.json
```

## Setup & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Vision API (optional — works out of the box in Mock Mode):**
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   - For **Mock Mode** (default, no key required):
     ```env
     VITE_VISION_PROVIDER=mock
     ```
   - For **Gemini Vision API**:
     ```env
     VITE_VISION_PROVIDER=gemini
     VITE_GEMINI_API_KEY=your_gemini_api_key
     VITE_GEMINI_MODEL=gemini-2.5-flash
     ```
   - For **OpenAI Vision API**:
     ```env
     VITE_VISION_PROVIDER=openai
     VITE_OPENAI_API_KEY=your_openai_api_key
     VITE_OPENAI_MODEL=gpt-4o-mini
     ```
   > You can also switch providers or supply a session-only key directly in the UI via the top-right **Mock Mode / Settings** button.

3. **Start the dev server:**
   ```bash
   npm run dev
   ```
   > **Note on Camera & WebXR:** Mobile browsers require **HTTPS** (or `localhost`) for `getUserMedia` camera access and WebXR sessions. Use a local HTTPS proxy or tunnel when testing on a physical phone over LAN.

4. **Run tests & production build:**
   ```bash
   npm test
   npm run build
   ```

## Adding Custom `.glb` Models

1. Place your `.glb` file inside `public/models/` (for example, `public/models/oscilloscope.glb`).
   - For **Exploded View** to separate individual components smoothly, export your model with multiple child meshes/nodes rather than a single merged mesh.
2. Register the new entry in `src/data/modelsCatalog.js`:
   ```js
   {
     id: 'oscilloscope',
     label: 'Digital Oscilloscope',
     category: 'Test Equipment',
     modelUrl: '/models/oscilloscope.glb',
     defaultScale: 1.0,
     accentColor: '#22d3ee',
     keywords: ['oscilloscope', 'scope', 'waveform'],
     sampleResult: {
       name: '4-Channel Digital Oscilloscope',
       category: 'Test Equipment',
       brand_guess: 'Rigol / Tektronix',
       matched_model_id: 'oscilloscope',
       description: 'Benchtop mixed-signal oscilloscope with 1 GSa/s sampling.',
       key_specs: { Bandwidth: '100 MHz', Channels: '4 Analog' },
       power_ports: { estimated_power: '45W AC Mains', ports: ['BNC ×4', 'USB Host', 'LAN'] },
     },
   }
   ```
3. Update `SYSTEM_PROMPT` in `src/services/visionApi.js` to include the new `matched_model_id` option so the Vision API maps to it automatically.
