import { describe, expect, test } from '@jest/globals';

import { productPath } from '../src/routes.js';

describe('productPath', () => {
  test('encodes reserved characters and Unicode within a single path segment', () => {
    expect(productPath('Café/Pro #1?')).toBe('/products/Caf%C3%A9%2FPro%20%231%3F');
  });

  test('preserves periods in otherwise valid IDs', () => {
    expect(productPath('pro..v2')).toBe('/products/pro..v2');
  });

  test.each(['', '.', '..', null, undefined, 42])('rejects invalid ID %p', (productId) => {
    expect(() => productPath(productId)).toThrow(TypeError);
  });
});
