/**
 * Catalog of supported 3D electronics models and fallback/demo specifications.
 * Each entry maps a `matched_model_id` from the Vision API to a .glb asset in /public/models/.
 */

export const MODELS_CATALOG = [
  {
    id: 'smartphone',
    label: 'Smartphone',
    category: 'Mobile Computing',
    modelUrl: '/models/smartphone.glb',
    defaultScale: 1.15,
    accentColor: '#22d3ee',
    keywords: ['phone', 'smartphone', 'iphone', 'galaxy', 'pixel', 'mobile', 'handset'],
    sampleResult: {
      name: 'Flagship 5G Smartphone',
      category: 'Smartphone',
      brand_guess: 'Apple / Samsung / Google',
      matched_model_id: 'smartphone',
      description:
        'Precision glass-and-titanium mobile compute unit with high-refresh LTPO OLED display, multi-lens computational camera array, and neural SoC.',
      key_specs: {
        Processor: '8-Core 3nm Mobile SoC + NPU',
        Display: '6.7" LTPO OLED (120Hz)',
        Memory: '12 GB LPDDR5X',
        Storage: '256 GB UFS 4.0 / NVMe',
        Wireless: '5G mmWave, Wi-Fi 7, BT 5.4, UWB',
        Power_Ports: 'USB-C 3.2 (PD 30W+) · 4,800 mAh Li-Ion',
      },
      power_ports: {
        estimated_power: '18–45W USB-PD / 15W Qi2 Wireless',
        ports: ['USB-C (DisplayPort Alt Mode)', 'Dual eSIM / Nano-SIM', 'MagSafe / Qi2 Coil'],
      },
    },
  },
  {
    id: 'laptop',
    label: 'Laptop Workstation',
    category: 'Personal Computing',
    modelUrl: '/models/laptop.glb',
    defaultScale: 0.95,
    accentColor: '#38bdf8',
    keywords: ['laptop', 'notebook', 'macbook', 'thinkpad', 'ultrabook', 'computer'],
    sampleResult: {
      name: 'Ultrabook Pro Workstation',
      category: 'Laptop',
      brand_guess: 'Apple / Lenovo / Dell',
      matched_model_id: 'laptop',
      description:
        'Unibody aluminum portable workstation engineered with active vapor-chamber cooling, mini-LED display, and high-bandwidth Thunderbolt I/O.',
      key_specs: {
        Processor: '12-Core ARM/x86 Hybrid CPU + 18-Core GPU',
        Display: '14.2" 3K Mini-LED (120Hz, 1600 nits)',
        Memory: '32 GB Unified / DDR5-6400',
        Storage: '1 TB PCIe Gen4 NVMe SSD',
        Wireless: 'Wi-Fi 6E / Wi-Fi 7, Bluetooth 5.3',
        Power_Ports: 'Thunderbolt 4 ×3 · HDMI 2.1 · SDXC · 72 Wh',
      },
      power_ports: {
        estimated_power: '65–140W USB-C PD 3.1',
        ports: ['3× Thunderbolt 4 / USB4', 'HDMI 2.1', '3.5mm High-Impedance Jack', 'SDXC UHS-II'],
      },
    },
  },
  {
    id: 'headphones',
    label: 'ANC Headphones',
    category: 'Personal Audio',
    modelUrl: '/models/headphones.glb',
    defaultScale: 1.05,
    accentColor: '#34d399',
    keywords: ['headphone', 'headphones', 'headset', 'earcup', 'audio', 'sony', 'bose', 'airpods'],
    sampleResult: {
      name: 'Studio ANC Wireless Headphones',
      category: 'Headphones',
      brand_guess: 'Sony / Bose / Sennheiser',
      matched_model_id: 'headphones',
      description:
        'Closed-back acoustic over-ear headphones combining 40mm dynamic neodymium drivers with hybrid 8-microphone active noise cancellation.',
      key_specs: {
        Drivers: '40mm Carbon-Composite Dynamic',
        ANC: 'Dual-Chip Hybrid ANC (-42 dB)',
        Codecs: 'LDAC, AAC, aptX Adaptive, SBC',
        Microphones: '8× Beamforming MEMS Array',
        Battery_Life: '38 hrs (ANC On) / 50 hrs (Off)',
        Power_Ports: 'USB-C Fast Charge · 3.5mm TRS Aux',
      },
      power_ports: {
        estimated_power: '5V / 1.5A USB-C (3h playback in 5 min)',
        ports: ['USB-C (Audio + Charging)', '3.5mm Analog TRS', 'Multipoint BT 5.3'],
      },
    },
  },
  {
    id: 'microcontroller',
    label: 'Microcontroller Board',
    category: 'Embedded Hardware',
    modelUrl: '/models/microcontroller.glb',
    defaultScale: 1.15,
    accentColor: '#fbbf24',
    keywords: ['microcontroller', 'arduino', 'esp32', 'raspberry', 'pcb', 'circuit', 'board', 'stm32'],
    sampleResult: {
      name: 'Dual-Core Wi-Fi/BLE MCU Dev Board',
      category: 'Microcontroller',
      brand_guess: 'Espressif / Arduino / Raspberry Pi',
      matched_model_id: 'microcontroller',
      description:
        'Compact embedded development board featuring a 240 MHz RISC-V/Xtensa SoC, integrated 2.4 GHz RF shield, onboard LDO regulator, and 38-pin GPIO headers.',
      key_specs: {
        MCU: 'Dual-Core 32-bit @ 240 MHz',
        Memory: '512 KB SRAM · 16 MB QSPI Flash',
        Radio: '802.11 b/g/n Wi-Fi + BLE 5.0',
        IO_Bus: '34× GPIO, SPI, I2C, I2S, UART, 12-bit ADC',
        Logic_Level: '3.3V CMOS (5V USB VBUS In)',
        Power_Ports: 'USB-C (UART/JTAG) · VIN 5V · 3V3 Out',
      },
      power_ports: {
        estimated_power: '0.25–1.5W Active Wi-Fi · 20 µA Deep Sleep',
        ports: ['USB-C (Native USB + Serial)', '2×19 Pin 2.54mm GPIO', 'Qwiic / STEMMA QT I2C'],
      },
    },
  },
  {
    id: 'smartwatch',
    label: 'Smartwatch',
    category: 'Wearable Tech',
    modelUrl: '/models/smartwatch.glb',
    defaultScale: 1.1,
    accentColor: '#a78bfa',
    keywords: ['watch', 'smartwatch', 'wearable', 'garmin', 'fitbit', 'apple watch'],
    sampleResult: {
      name: 'Titanium Biometric Smartwatch',
      category: 'Smartwatch',
      brand_guess: 'Apple / Garmin / Samsung',
      matched_model_id: 'smartwatch',
      description:
        'Rugged wrist-worn telemetry unit housing sapphire LTPO OLED optics, dual-frequency L1/L5 GNSS, and multi-wavelength PPG + ECG biometric sensors.',
      key_specs: {
        Chipset: 'Dual-Core SiP + Ultra-Low-Power Co-Processor',
        Display: '1.9" Sapphire OLED (2000 nits)',
        Sensors: 'Optical HR, SpO2, ECG, Barometer, Depth',
        GNSS: 'Dual-Frequency L1 + L5 GPS',
        Ingress: '100m Water Resistance (EN13319)',
        Power_Ports: 'Magnetic Qi Puck · 36–72h Battery',
      },
      power_ports: {
        estimated_power: '2.5–5W Magnetic Inductive Fast Charge',
        ports: ['Magnetic Inductive Rear Ring', 'NFC / UWB Transceiver', 'eSIM'],
      },
    },
  },
];

export const DEFAULT_CATALOG_ITEM = MODELS_CATALOG[0];

/**
 * Look up a catalog model entry by exact ID.
 */
export function getCatalogModelById(modelId) {
  if (!modelId) return null;
  const normalized = String(modelId).trim().toLowerCase();
  return MODELS_CATALOG.find((item) => item.id === normalized) || null;
}

/**
 * Fuzzy-match a category string or label to a known catalog model ID.
 * Prefers exact ID matches and word-boundary matches (longest keyword first)
 * so substrings like "phone" inside "headphones" do not shadow "headphones".
 * Returns null when no known category matches (triggering procedural fallback).
 */
export function matchCategoryToModelId(categoryOrName = '') {
  const haystack = String(categoryOrName).toLowerCase().trim();
  if (!haystack) return null;

  for (const entry of MODELS_CATALOG) {
    if (entry.id === haystack) return entry.id;
  }

  const ranked = MODELS_CATALOG.flatMap((entry) =>
    entry.keywords.map((kw) => ({ id: entry.id, kw }))
  ).sort((a, b) => b.kw.length - a.kw.length);

  for (const { id, kw } of ranked) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(haystack)) {
      return id;
    }
  }

  for (const { id, kw } of ranked) {
    if (haystack.includes(kw)) {
      return id;
    }
  }

  return null;
}

/**
 * Build a full scan record from a catalog preset (for quick demos or fallback).
 */
export function createSampleScanRecord(modelId = 'microcontroller', thumbnailUrl = null) {
  const entry = getCatalogModelById(modelId) || DEFAULT_CATALOG_ITEM;
  return {
    id: `${entry.id}-${Date.now()}`,
    timestamp: new Date().toISOString(),
    thumbnailUrl,
    source: 'mock',
    confidence: 0.94,
    ...entry.sampleResult,
  };
}
