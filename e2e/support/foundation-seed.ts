import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Viewport = { type: 'previewViewport'; name: string; width: number; height: number };
type Seed = {
  scenarios: Record<string, string[]>;
  records: Record<string, Viewport | { type: string }>;
};

const seedPath = resolve(__dirname, '../../frontend/e2e/fixtures/feat-000-foundation.seed.json');
const seed: Seed = JSON.parse(readFileSync(seedPath, 'utf8'));

export function previewViewport(name: string) {
  const viewport = seed.scenarios['FAC-001']
    .map((recordId) => seed.records[recordId])
    .find((record): record is Viewport =>
      record?.type === 'previewViewport' && 'name' in record && record.name === name,
    );

  if (!viewport) throw new Error(`No FAC-001 viewport seed for ${name}`);
  return { width: viewport.width, height: viewport.height };
}
