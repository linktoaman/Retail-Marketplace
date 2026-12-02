import { expect, test } from '@jest/globals';

import cartReducer from '../src/cart/cartReducer.js';
import cartSelectors from '../src/cart/cartSelectors.js';
import { getProduct } from '../src/catalog/catalog.js';
import { formatUsdCents } from '../src/catalog/money.js';

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-001 / AC-001: Verifies exact Alder cart totals. */
test('merges repeated additions and derives exact subtotals from catalog prices', () => {
  const state = ['alder', 'alder', 'alder-go'].reduce(
    (cart, productId) => cartReducer(cart, { type: 'add', productId }),
    undefined,
  );
  const { lines, unitCount, totalCents, isEmpty } = cartSelectors(state);

  expect(state).toEqual({ alder: 2, 'alder-go': 1 });
  expect(lines).toEqual([
    { product: getProduct('alder'), quantity: 2, subtotalCents: 139800n },
    { product: getProduct('alder-go'), quantity: 1, subtotalCents: 49900n },
  ]);
  expect(unitCount).toBe(3n);
  expect(totalCents).toBe(189700n);
  expect(formatUsdCents(totalCents)).toBe('$1,897.00');
  expect(formatUsdCents(lines[0].subtotalCents)).toBe('$1,398.00');
  expect(isEmpty).toBe(false);
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-001 / AC-001: Verifies invalid edits are no-ops. */
test.each([0, -1, 1.5, '2', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  'preserves the existing cart for an invalid quantity of %s',
  (quantity) => {
    const state = Object.freeze({ alder: 2, 'alder-go': 1 });

    expect(cartReducer(state, { type: 'update', productId: 'alder', quantity })).toBe(state);
  },
);

test('updates, removes and clears lines without mutating the previous cart', () => {
  const state = Object.freeze({ alder: 2, 'alder-go': 1 });
  const updated = cartReducer(state, { type: 'update', productId: 'alder', quantity: 5 });
  const removed = cartReducer(updated, { type: 'remove', productId: 'alder' });
  const cleared = cartReducer(removed, { type: 'clear' });

  expect(state).toEqual({ alder: 2, 'alder-go': 1 });
  expect(updated).toEqual({ alder: 5, 'alder-go': 1 });
  expect(removed).toEqual({ 'alder-go': 1 });
  expect(cleared).toEqual({});
  expect(cartReducer(cleared, { type: 'clear' })).toBe(cleared);
  expect(cartSelectors(cleared)).toEqual({ lines: [], unitCount: 0n, totalCents: 0n, isEmpty: true });
});

test('ignores unknown and inherited keys and does not update a missing line', () => {
  const state = Object.freeze(Object.assign(Object.create({ alder: 7 }), { retired: 3 }));

  expect(cartReducer(state, { type: 'add', productId: '__proto__' })).toBe(state);
  expect(cartReducer(state, { type: 'update', productId: 'retired', quantity: 5 })).toBe(state);
  expect(cartReducer(state, { type: 'update', productId: 'alder', quantity: 5 })).toBe(state);
  expect(cartReducer(state, { type: 'remove', productId: 'constructor' })).toBe(state);
  expect(cartReducer(state, { type: 'add', productId: 'alder' })).toEqual({ retired: 3, alder: 1 });
  expect(cartSelectors(state)).toEqual({ lines: [], unitCount: 0n, totalCents: 0n, isEmpty: true });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-001 / AC-001: Verifies exact large totals and overflow. */
test('keeps maximum safe line quantities and derives aggregates beyond the safe number range', () => {
  const limit = Number.MAX_SAFE_INTEGER;
  const state = Object.freeze({ alder: limit, 'alder-go': limit });

  expect(cartReducer({}, { type: 'update', productId: 'alder', quantity: limit })).toEqual({});
  expect(cartReducer({ alder: 1 }, { type: 'update', productId: 'alder', quantity: limit }))
    .toEqual({ alder: limit });
  expect(cartReducer(state, { type: 'add', productId: 'alder' })).toBe(state);
  expect(cartSelectors(state)).toMatchObject({
    unitCount: 18014398509481982n,
    totalCents: 119800n * 9007199254740991n,
    lines: [
      { subtotalCents: 69900n * 9007199254740991n },
      { subtotalCents: 49900n * 9007199254740991n },
    ],
  });
});
