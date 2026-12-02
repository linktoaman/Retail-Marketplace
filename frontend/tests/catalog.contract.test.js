import { expect, test } from '@jest/globals';

import records from '../src/catalog/products.json';
import validateCatalog from '../src/catalog/validateCatalog.js';

const product = {
  id: 'trail-air',
  name: 'Trail Air',
  brand: 'Alder',
  description: 'A lightweight laptop.',
  priceCents: 69999,
  screen: '14″',
  specs: { processor: 'Intel Core i5', display: '14″ IPS', weight: '3 lb', memoryGB: 8, storageGB: 256 },
};

/** ac0eb8152cd54300a96b09233c593b33 / TASK-003 / AC-004: Checks the bundled fixture and its variety. */
test('validates the fixture and requires multiple brands and all three price bands', () => {
  expect(() => validateCatalog(records)).not.toThrow();
  expect(new Set(records.map(({ brand }) => brand)).size).toBeGreaterThan(1);

  const prices = records.map(({ priceCents }) => priceCents);
  expect(prices.some((price) => price < 70000)).toBe(true);
  expect(prices.some((price) => price >= 70000 && price < 100000)).toBe(true);
  expect(prices.some((price) => price >= 100000)).toBe(true);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-003 / AC-004: Rejects malformed fixture structures. */
test.each([
  ['non-array catalog', {}, 'Catalog must be an array'],
  ['non-object entry', [null], 'Catalog entry 0 must be a product object'],
  ['invalid slug', [{ ...product, id: 'Invalid ID' }], 'lowercase slug ID'],
  ['blank name', [{ ...product, name: ' ' }], 'name must be a nonblank string'],
  ['fractional cents', [{ ...product, priceCents: 69999.5 }], 'priceCents must be a positive safe integer'],
  ['array specs', [{ ...product, specs: [] }], 'specs must be an object'],
  [
    'missing memory',
    [{ ...product, specs: { ...product.specs, memoryGB: undefined } }],
    'memoryGB must be a positive safe integer',
  ],
])('rejects a %s', (_label, invalidRecords, message) => {
  expect(() => validateCatalog(invalidRecords)).toThrow(message);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-003 / AC-004: Rejects distinct records sharing an ID. */
test('rejects duplicate IDs even when the names are different', () => {
  const duplicate = { ...product, name: 'Different laptop' };

  expect(() => validateCatalog([product, duplicate])).toThrow(`Duplicate catalog ID: ${product.id}`);
});
