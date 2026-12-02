import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type Criteria = { search: string; brand: string; priceBand: string };
export type Product = {
  id: string;
  name: string;
  brand: string;
  priceCents: number;
  description: string;
  screen: string;
  specs: { processor: string; memoryGB: number; storageGB: number; display: string; weight: string };
};

type Catalog = 'bundled' | 'syntheticPriceBoundaries';
type Results = { criteria: Criteria; expectedProductIds: string[] };
type Viewport = { name: string; width: number; height: number; cardColumns: number };
type Records = {
  'unfiltered-listing': Results & { catalog: Catalog; currency: string; expectsSeparateCatalogRequest: boolean };
  'invalid-catalog-examples': { catalog: Catalog; examples: {
    defect: string; productId: string; changes: Partial<Product>; expectedContractResult: string;
  }[] };
  'intersection-criteria': { catalog: Catalog; stages: Results[] };
  'price-band-examples': { catalog: Catalog; examples: (Results & { label: string })[] };
  'chip-and-empty-reset': { catalog: Catalog; removedCriterion: keyof Criteria; initial: Results;
    afterRemoval: Results; noResults: Results; afterReset: Results };
  'detail-navigation': { catalog: Catalog; criteriaBeforeOpening: Criteria; firstProductId: string;
    criteriaAfterReturning: Criteria; expectedProductIdsAfterReturning: string[];
    criteriaBeforeOpeningSecond: Criteria; secondProductId: string; expectedActionLabel: string };
  'unknown-product-recovery': { catalog: Catalog; unknownLookupValue: string;
    expectedRecoveryLabel: string; expectedProductIdsAfterRecovery: string[] };
  'viewport-desktop': Viewport;
  'viewport-mobile': Viewport;
  'responsive-browsing': { catalog: Catalog; initialCriteria: Criteria; criteria: Criteria;
    expectedProductIds: string[]; detailProductId: string };
};

const seedPath = resolve(__dirname, '../../frontend/e2e/fixtures/feat-001-catalog-discovery.seed.json');
const seed = JSON.parse(readFileSync(seedPath, 'utf8')) as {
  catalogs: Record<Catalog, string[]>;
  records: Record<string, Product | Records[keyof Records]>;
  scenarios: Record<string, string[]>;
};

export function catalogSeed(facId: string) {
  const linkedRecords = seed.scenarios[facId];

  function record<Key extends keyof Records>(key: Key): Records[Key] {
    if (!linkedRecords.includes(key)) throw new Error(`${key} is not linked to ${facId}`);
    return seed.records[key] as Records[Key];
  }

  function products(catalog: Catalog, productIds = seed.catalogs[catalog]): Product[] {
    const linked = linkedRecords.some((key) => {
      const value = seed.records[key];
      return value && 'catalog' in value && value.catalog === catalog;
    });
    if (!linked) throw new Error(`${catalog} is not linked to ${facId}`);

    return productIds.map((id) => {
      const value = seed.records[id];
      if (!seed.catalogs[catalog].includes(id) || !value || !('id' in value)) {
        throw new Error(`${id} is not in the linked ${catalog} catalog`);
      }
      return value;
    });
  }

  return { record, products };
}
