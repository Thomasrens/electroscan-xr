import {
  MODELS_CATALOG,
  getCatalogModelById,
  matchCategoryToModelId,
} from '../data/modelsCatalog.js';

const SYSTEM_PROMPT = `You are an expert hardware teardown & electronics identification AI.
Analyze the provided image of an electronic device, circuit board, or gadget.
Return ONLY a strict JSON object with these exact keys:
{
  "name": "Specific device name or accurate hardware type",
  "category": "One of: Smartphone, Laptop, Headphones, Microcontroller, Smartwatch, or another concise category",
  "brand_guess": "Most likely brand or OEM (or 'Generic / Unbranded')",
  "key_specs": {
    "Processor_or_Chip": "...",
    "Display_or_Interface": "...",
    "Memory_or_Capacity": "...",
    "Connectivity": "...",
    "Power_Source": "..."
  },
  "power_ports": {
    "estimated_power": "Estimated wattage / voltage / battery spec",
    "ports": ["List", "of", "likely", "ports"]
  },
  "description": "Concise 1-2 sentence technical overview of the device and architecture.",
  "matched_model_id": "Must be one of: smartphone, laptop, headphones, microcontroller, smartwatch, or unknown"
}`;

export class VisionApiError extends Error {
  constructor(message, code = 'VISION_API_ERROR', status = null) {
    super(message);
    this.name = 'VisionApiError';
    this.code = code;
    this.status = status;
  }
}

/**
 * Read active Vision API configuration from Vite env or optional runtime overrides.
 */
export function getVisionConfig(overrides = {}) {
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const provider = (
    overrides.provider ||
    env.VITE_VISION_PROVIDER ||
    'mock'
  )
    .trim()
    .toLowerCase();

  const geminiApiKey = (overrides.geminiApiKey ?? env.VITE_GEMINI_API_KEY ?? '').trim();
  const geminiModel = (overrides.geminiModel || env.VITE_GEMINI_MODEL || 'gemini-2.5-flash').trim();

  const openaiApiKey = (overrides.openaiApiKey ?? env.VITE_OPENAI_API_KEY ?? '').trim();
  const openaiModel = (overrides.openaiModel || env.VITE_OPENAI_MODEL || 'gpt-4o-mini').trim();

  const hasLiveKey =
    (provider === 'gemini' && Boolean(geminiApiKey)) ||
    (provider === 'openai' && Boolean(openaiApiKey));

  return {
    provider,
    geminiApiKey,
    geminiModel,
    openaiApiKey,
    openaiModel,
    effectiveMode: provider === 'mock' || !hasLiveKey ? 'mock' : provider,
  };
}

/**
 * Strip data URL prefix into { mimeType, base64Data }.
 */
export function parseDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.includes(',')) {
    throw new VisionApiError('Captured frame is not a valid image data URL.', 'INVALID_IMAGE');
  }
  const [header, base64Data] = dataUrl.split(',', 2);
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  if (!base64Data) {
    throw new VisionApiError('Captured frame image payload is empty.', 'INVALID_IMAGE');
  }
  return { mimeType, base64Data };
}

/**
 * Extract JSON object from raw LLM response text (handles optional markdown fences).
 */
export function extractJsonPayload(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new VisionApiError('Vision API returned an empty response.', 'INVALID_RESPONSE');
  }
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // fall through
      }
    }
    throw new VisionApiError('Vision API did not return valid JSON.', 'INVALID_JSON');
  }
}

/**
 * Normalize raw Vision JSON into the canonical app schema:
 * { name, category, brand_guess, key_specs, description, matched_model_id, ... }
 */
export function normalizeVisionResult(raw, extra = {}) {
  const safe = raw && typeof raw === 'object' ? raw : {};
  const category = String(safe.category || 'Electronic Device').trim();
  const name = String(safe.name || 'Unidentified Electronic Hardware').trim();

  const rawMatched = String(safe.matched_model_id || '').trim().toLowerCase();
  const matchedModelId =
    getCatalogModelById(rawMatched)?.id ||
    matchCategoryToModelId(`${rawMatched} ${category} ${name}`) ||
    'unknown';

  const keySpecs =
    safe.key_specs && typeof safe.key_specs === 'object' && !Array.isArray(safe.key_specs)
      ? safe.key_specs
      : { Status: 'Visual inspection complete' };

  const powerPorts =
    safe.power_ports && typeof safe.power_ports === 'object'
      ? {
          estimated_power: String(safe.power_ports.estimated_power || '5V–20V DC / Li-Ion'),
          ports: Array.isArray(safe.power_ports.ports) ? safe.power_ports.ports : ['USB / Power Input'],
        }
      : {
          estimated_power: keySpecs.Power_Ports || keySpecs.Power_Source || 'Standard DC / Battery',
          ports: ['Inspect chassis I/O in 3D view'],
        };

  return {
    id: extra.id || `${matchedModelId}-${Date.now()}`,
    timestamp: extra.timestamp || new Date().toISOString(),
    thumbnailUrl: extra.thumbnailUrl || null,
    source: extra.source || 'live',
    confidence: typeof safe.confidence === 'number' ? safe.confidence : 0.91,
    name,
    category,
    brand_guess: String(safe.brand_guess || 'Unknown OEM').trim(),
    key_specs: keySpecs,
    power_ports: powerPorts,
    description: String(
      safe.description || 'Electronic assembly captured and mapped to interactive 3D telemetry.'
    ).trim(),
    matched_model_id: matchedModelId,
  };
}

async function analyzeWithGemini(imageDataUrl, config) {
  const { mimeType, base64Data } = parseDataUrl(imageDataUrl);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.geminiModel
  )}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new VisionApiError(
      `Gemini Vision API error (${response.status}): ${errBody.slice(0, 180) || response.statusText}`,
      response.status === 401 || response.status === 403 ? 'AUTH_ERROR' : 'HTTP_ERROR',
      response.status
    );
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = extractJsonPayload(text);
  return normalizeVisionResult(parsed, { source: 'gemini', thumbnailUrl: imageDataUrl });
}

async function analyzeWithOpenAI(imageDataUrl, config) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiModel,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Identify this electronic item and return the required JSON schema.' },
            { type: 'image_url', image_url: { url: imageDataUrl, detail: 'low' } },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new VisionApiError(
      `OpenAI Vision API error (${response.status}): ${errBody.slice(0, 180) || response.statusText}`,
      response.status === 401 ? 'AUTH_ERROR' : 'HTTP_ERROR',
      response.status
    );
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  const parsed = extractJsonPayload(text);
  return normalizeVisionResult(parsed, { source: 'openai', thumbnailUrl: imageDataUrl });
}

let mockCycleIndex = 0;

/**
 * Deterministic-friendly mock analyzer for local testing without an API key.
 * Uses optional `hintModelId` or filename clues, otherwise cycles through catalog models.
 */
export async function analyzeWithMock(imageDataUrl, options = {}) {
  const delayMs = typeof options.mockDelayMs === 'number' ? options.mockDelayMs : 850;
  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  let matchedEntry = null;
  if (options.hintModelId) {
    matchedEntry = getCatalogModelById(options.hintModelId);
  }
  if (!matchedEntry && options.filenameHint) {
    const guessedId = matchCategoryToModelId(options.filenameHint);
    matchedEntry = getCatalogModelById(guessedId);
  }
  if (!matchedEntry) {
    matchedEntry = MODELS_CATALOG[mockCycleIndex % MODELS_CATALOG.length];
    mockCycleIndex += 1;
  }

  return normalizeVisionResult(matchedEntry.sampleResult, {
    source: 'mock',
    confidence: 0.92,
    thumbnailUrl: imageDataUrl || null,
  });
}

/**
 * Primary service function called by ScannerView.
 * Routes to Gemini, OpenAI, or Mock mode, with optional graceful fallback on API errors.
 */
export async function analyzeElectronicFrame(imageDataUrl, options = {}) {
  const config = getVisionConfig(options.configOverrides);

  if (config.effectiveMode === 'mock') {
    return analyzeWithMock(imageDataUrl, options);
  }

  try {
    if (config.effectiveMode === 'gemini') {
      return await analyzeWithGemini(imageDataUrl, config);
    }
    if (config.effectiveMode === 'openai') {
      return await analyzeWithOpenAI(imageDataUrl, config);
    }
    return await analyzeWithMock(imageDataUrl, options);
  } catch (err) {
    if (options.fallbackToMockOnError) {
      const mockResult = await analyzeWithMock(imageDataUrl, { ...options, mockDelayMs: 250 });
      return {
        ...mockResult,
        source: 'mock-fallback',
        apiWarning: err instanceof Error ? err.message : 'Vision API failed; used offline mock.',
      };
    }
    if (err instanceof VisionApiError) {
      throw err;
    }
    throw new VisionApiError(
      err instanceof Error ? err.message : 'Network error contacting Vision API.',
      'NETWORK_ERROR'
    );
  }
}
