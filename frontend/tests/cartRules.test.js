import { expect, test } from '@jest/globals';

import cartReducer from '../src/cart/cartReducer.js';
import cartSelectors from '../src/cart/cartSelectors.js';
import { getProduct } from '../src/catalog/catalog.js';

const runLimit = Number.MAX_SAFE_INTEGER;

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Adds and merges by catalog ID. */
test('adds different products on separate lines and merges a repeated add', () => {
  const first = cartReducer(undefined, { type: 'add', productId: 'alder' });
  const second = cartReducer(first, { type: 'add', productId: 'meridian' });
  const merged = cartReducer(second, { type: 'add', productId: 'alder' });

  expect(first).toEqual({ alder: 1 });
  expect(second).toEqual({ alder: 1, meridian: 1 });
  expect(merged).toEqual({ alder: 2, meridian: 1 });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Rejects invalid replacements. */
test.each([0, -1, 1.5, '2', NaN, Infinity, runLimit + 1])(
  'leaves the line unchanged when the replacement quantity is %s',
  (quantity) => {
    const state = Object.freeze({ alder: 2 });

    expect(cartReducer(state, { type: 'update', productId: 'alder', quantity })).toBe(state);
  },
);

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Blocks overflow and keeps totals exact. */
test('accepts the largest safe line quantity without rounding subtotals or aggregates', () => {
  const state = cartReducer({ alder: 1, meridian: runLimit }, {
    type: 'update', productId: 'alder', quantity: runLimit,
  });
  const alder = getProduct('alder');
  const meridian = getProduct('meridian');
  const alderSubtotal = BigInt(alder.priceCents) * BigInt(runLimit);
  const meridianSubtotal = BigInt(meridian.priceCents) * BigInt(runLimit);

  expect(state).toEqual({ alder: runLimit, meridian: runLimit });
  expect(cartReducer(state, { type: 'add', productId: 'alder' })).toBe(state);
  expect(cartSelectors({ ...state, retired: 1 })).toEqual({
    lines: [
      { product: alder, quantity: runLimit, subtotalCents: alderSubtotal },
      { product: meridian, quantity: runLimit, subtotalCents: meridianSubtotal },
    ],
    unitCount: 18014398509481982n,
    totalCents: alderSubtotal + meridianSubtotal,
    isEmpty: false,
  });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Removes and clears immutably. */
test('removes only the selected line, then clears to an empty summary', () => {
  const state = Object.freeze({ alder: 2, meridian: 1 });
  const removed = cartReducer(state, { type: 'remove', productId: 'alder' });
  const cleared = cartReducer(removed, { type: 'clear' });

  expect(state).toEqual({ alder: 2, meridian: 1 });
  expect(removed).toEqual({ meridian: 1 });
  expect(cleared).toEqual({});
  expect(cartReducer(cleared, { type: 'clear' })).toBe(cleared);
  expect(cartSelectors(cleared)).toEqual({ lines: [], unitCount: 0n, totalCents: 0n, isEmpty: true });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Preserves state for no-op actions. */
test.each([
  null,
  { type: 'unknown' },
  { type: 'add', productId: 'retired' },
  { type: 'update', productId: 'meridian', quantity: 2 },
  { type: 'update', productId: 'retired', quantity: 2 },
  { type: 'update', productId: 'alder', quantity: 2 },
  { type: 'remove', productId: 'constructor' },
  { type: 'remove', productId: 42 },
])('does not replace state for %j', (action) => {
  const state = Object.freeze({ alder: 2, retired: 1 });

  expect(cartReducer(state, action)).toBe(state);
});
