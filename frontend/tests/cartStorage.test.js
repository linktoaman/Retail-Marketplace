/** @jest-environment jsdom */

import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';

import { CART_STORAGE_KEY, readCart, saveCart } from '../src/cart/cartStorage.js';

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  jest.restoreAllMocks();
  window.localStorage.clear();
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Round-trips and clears the snapshot. */
test('stores only IDs and quantities and clears only the cart key', () => {
  const quantities = { alder: 2, meridian: Number.MAX_SAFE_INTEGER };
  window.localStorage.setItem('other-preference', 'keep');

  expect(readCart()).toEqual({ status: 'missing', quantities: {} });
  expect(saveCart(quantities)).toEqual({ status: 'saved' });
  expect(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY))).toEqual(quantities);
  expect(readCart()).toEqual({ status: 'restored', quantities });

  expect(saveCart({})).toEqual({ status: 'saved' });
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  expect(window.localStorage.getItem('other-preference')).toBe('keep');
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Rejects an entire malformed snapshot. */
test.each([
  '{broken',
  'null',
  '[]',
  '42',
  '{"alder":2,"meridian":0}',
  '{"alder":2,"meridian":-1}',
  '{"alder":2,"meridian":1.5}',
  '{"alder":2,"meridian":"3"}',
  '{"alder":2,"meridian":9007199254740992}',
  '{"alder":{"quantity":2,"priceCents":1}}',
])('reports unreadable for %s without rewriting storage', (snapshot) => {
  window.localStorage.setItem(CART_STORAGE_KEY, snapshot);

  expect(readCart()).toEqual({ status: 'unreadable', quantities: {} });
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(snapshot);
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Drops missing IDs, not valid lines. */
test('reconciles unavailable IDs but does not mutate storage on read', () => {
  const snapshot = '{"retired":1,"alder":2,"__proto__":3}';
  window.localStorage.setItem(CART_STORAGE_KEY, snapshot);

  expect(readCart()).toEqual({ status: 'unavailable-products', quantities: { alder: 2 } });
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(snapshot);
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Distinguishes read, write and clear errors. */
test.each([
  ['getItem', 'get', () => readCart(), []],
  ['setItem', 'set', () => saveCart({ alder: 5 }), ['{"alder":5}']],
  ['removeItem', 'remove', () => saveCart({}), []],
])('reports an exception from %s and leaves the last saved snapshot intact', (
  method, operation, attempt, extraArguments,
) => {
  const snapshot = '{"alder":2}';
  window.localStorage.setItem(CART_STORAGE_KEY, snapshot);
  const storageCall = jest.spyOn(Storage.prototype, method).mockImplementationOnce(() => {
    throw new DOMException('Storage unavailable', 'SecurityError');
  });

  expect(attempt()).toEqual({ status: 'storage-error', operation });
  expect(storageCall).toHaveBeenCalledWith(CART_STORAGE_KEY, ...extraArguments);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(snapshot);
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Handles a blocked storage getter. */
test('reports storage access failure before attempting any operation', () => {
  jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Storage blocked', 'SecurityError');
  });

  const failure = { status: 'storage-error', operation: 'access' };
  expect(readCart()).toEqual(failure);
  expect(saveCart({ alder: 1 })).toEqual(failure);
  expect(saveCart({})).toEqual(failure);
});
