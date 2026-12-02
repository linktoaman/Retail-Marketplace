import { expect, test } from '@jest/globals';

import { getProduct, products } from '../src/catalog/catalog.js';
import { formatUsdCents } from '../src/catalog/money.js';
import validateCatalog from '../src/catalog/validateCatalog.js';

/** ac0eb8152cd54300a96b09233c593b33 / TASK-001 / AC-001: Looks up and formats Alder Air 13. */
test('resolves the stable Alder product ID and formats its catalog price', () => {
  const product = getProduct('alder');

  expect(product).toMatchObject({ name: 'Alder Air 13', priceCents: 69900 });
  expect(formatUsdCents(product.priceCents)).toBe('$699.00');
});

test('keeps the fixture order and returns undefined for missing IDs', () => {
  expect(products.map(({ id }) => id)).toEqual([
    'alder', 'meridian', 'northline', 'alder-go', 'meridian-flex', 'northline-arc',
  ]);
  expect(getProduct('ALDER')).toBeUndefined();
  expect(getProduct('toString')).toBeUndefined();
});

test.each([
  [0, '$0.00'],
  [-1, '-$0.01'],
  [123456, '$1,234.56'],
  [900719925474099312345n, '$9,007,199,254,740,993,123.45'],
])('formats %s cents exactly', (cents, expected) => {
  expect(formatUsdCents(cents)).toBe(expected);
});

test('rejects fractional cents', () => {
  expect(() => formatUsdCents(0.5)).toThrow(TypeError);
});

test('rejects duplicate catalog IDs', () => {
  const product = getProduct('alder');

  expect(() => validateCatalog([product, product])).toThrow('Duplicate catalog ID: alder');
});

test('rejects unsafe prices and mismatched display sizes', () => {
  const product = getProduct('alder');

  expect(() => validateCatalog([{ ...product, priceCents: 2 ** 53 }])).toThrow('alder.priceCents');
  expect(() => validateCatalog([{ ...product, screen: '14″' }])).toThrow('alder.screen');
});
