import { expect, test } from '@jest/globals';

import { defaultFilters, filterProducts } from '../src/catalog/filters.js';

const products = [
  { name: 'Trail Air', brand: 'Alder', priceCents: 69999 },
  { name: 'Trail Air Plus', brand: 'Alder', priceCents: 70000 },
  { name: 'Trail Studio', brand: 'Meridian', priceCents: 99999 },
  { name: 'Summit Pro', brand: 'Alder', priceCents: 100000 },
];

/** ac0eb8152cd54300a96b09233c593b33 / TASK-003 / AC-004: Checks both sides of each price cutoff. */
test.each([
  ['under-700', [69999]],
  ['700-to-999', [70000, 99999]],
  ['1000-and-up', [100000]],
])('returns exactly the boundary prices in %s', (priceBand, expectedCents) => {
  const matches = filterProducts(products, { ...defaultFilters, priceBand });

  expect(matches.map(({ priceCents }) => priceCents)).toEqual(expectedCents);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-003 / AC-004: Checks trimmed, case-insensitive name search. */
test('normalizes search text and matches only partial product names', () => {
  expect(filterProducts(products, { ...defaultFilters, search: '  aIR  ' }))
    .toEqual([products[0], products[1]]);
  expect(filterProducts(products, { ...defaultFilters, search: 'Meridian' })).toEqual([]);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-003 / AC-004: Checks intersection, no matches, and reset. */
test('requires all active criteria and restores the original order when cleared', () => {
  const filters = { search: '  tRaIL  ', brand: 'Alder', priceBand: '700-to-999' };

  expect(filterProducts(products, filters)).toEqual([products[1]]);
  expect(filterProducts(products, { ...filters, priceBand: '1000-and-up' })).toEqual([]);
  expect(filterProducts(products, defaultFilters)).toEqual(products);
});
