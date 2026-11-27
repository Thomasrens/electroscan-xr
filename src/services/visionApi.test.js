import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MODELS_CATALOG,
  getCatalogModelById,
  matchCategoryToModelId,
} from '../data/modelsCatalog.js';
import {
  VisionApiError,
  analyzeElectronicFrame,
  extractJsonPayload,
  normalizeVisionResult,
  parseDataUrl,
} from './visionApi.js';

describe('modelsCatalog', () => {
  it('resolves exact IDs and keyword category matches', () => {
    expect(getCatalogModelById('SMARTPHONE')?.id).toBe('smartphone');
    expect(matchCategoryToModelId('ESP32 Arduino Dev Board')).toBe('microcontroller');
    expect(matchCategoryToModelId('Sony WH-1000XM5 Headphones')).toBe('headphones');
    expect(matchCategoryToModelId('Unknown Oscilloscope Probe')).toBeNull();
  });

  it('ships valid binary glTF (.glb) files for all catalog entries', () => {
    const rootDir = path.resolve(process.cwd(), 'public');
    for (const entry of MODELS_CATALOG) {
      const glbPath = path.join(rootDir, entry.modelUrl.replace(/^\//, ''));
      expect(fs.existsSync(glbPath)).toBe(true);
      const buf = fs.readFileSync(glbPath);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');
      expect(buf.readUInt32LE(4)).toBe(2);
    }
  });
});

describe('visionApi', () => {
  it('parses valid base64 data URLs and rejects invalid payloads', () => {
    const parsed = parseDataUrl('data:image/jpeg;base64,SGVsbG8=');
    expect(parsed).toEqual({ mimeType: 'image/jpeg', base64Data: 'SGVsbG8=' });
    expect(() => parseDataUrl('not-a-data-url')).toThrow(VisionApiError);
  });

  it('extracts JSON wrapped in markdown code fences', () => {
    const obj = extractJsonPayload('```json\n{"name":"Pixel 9","category":"Smartphone"}\n```');
    expect(obj).toEqual({ name: 'Pixel 9', category: 'Smartphone' });
  });

  it('normalizes partial payloads into the full canonical schema', () => {
    const normalized = normalizeVisionResult({
      name: 'MacBook Pro 14',
      category: 'Laptop',
      brand_guess: 'Apple',
    });
    expect(normalized.matched_model_id).toBe('laptop');
    expect(normalized.key_specs).toBeTypeOf('object');
    expect(normalized.power_ports.ports.length).toBeGreaterThan(0);
  });

  it('runs deterministic mock analysis when configured in mock mode', async () => {
    const result = await analyzeElectronicFrame(null, {
      hintModelId: 'smartwatch',
      mockDelayMs: 0,
      configOverrides: { provider: 'mock' },
    });
    expect(result.matched_model_id).toBe('smartwatch');
    expect(result.source).toBe('mock');
    expect(result.name).toBeTruthy();
  });
});
