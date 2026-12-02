import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Criterion = 'FAC-001' | 'FAC-002' | 'FAC-003';
export type CartItem = { productId: string; quantity: number };
type RecordByType = {
  previewViewport: { name: string; width: number; height: number };
  route: { path: string; expectedView?: string; recoveryPath?: string };
  staticFile: { path?: string; expectedStatusWithApprovedAccess?: number; pathSource?: string };
  cart: { items: CartItem[] };
  accessProfile: { session: string; inApprovedGroup?: boolean; expectedProtectedRead: string };
  releaseFixture: {
    artifactFixture: string;
    configFixture: string;
    catalogExamples: { productId: string; priceCents: number }[];
    savedCartRecord?: string;
    absentProductIds?: string[];
    expectedRestoredItems?: CartItem[];
    expectedTotalCents?: number;
  };
};

const seed = JSON.parse(readFileSync(resolve(__dirname,
  '../../frontend/e2e/fixtures/feat-002-store-navigation.seed.json'), 'utf8'));

export function navigationRecord<Kind extends keyof RecordByType>(criterion: Criterion, id: string, kind: Kind): RecordByType[Kind] {
  const record = seed.records[id];
  if (!seed.scenarios[criterion].includes(id) || record?.type !== kind) {
    throw new Error(`No linked ${kind} record ${id} for ${criterion}`);
  }
  return record;
}
