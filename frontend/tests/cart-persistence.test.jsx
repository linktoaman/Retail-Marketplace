/** @jest-environment jsdom */

import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import CartProvider, { useCart } from '../src/cart/CartProvider.jsx';
import { CART_STORAGE_KEY, readCart, saveCart } from '../src/cart/cartStorage.js';
import { getProduct } from '../src/catalog/catalog.js';

let previousActEnvironment;
let container;
let root;

beforeEach(() => {
  previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.localStorage.clear();
});

afterEach(async () => {
  if (root) {
    await act(async () => root.unmount());
    container.remove();
    root = null;
  }
  jest.restoreAllMocks();
  window.localStorage.clear();
  globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
});

function CartProbe() {
  const {
    summary, addItem, updateQuantity, removeItem, clearCart, restoreNotice, persistenceWarning,
  } = useCart();

  return (
    <>
      <output data-cart>{`${summary.unitCount}:${summary.totalCents}`}</output>
      {restoreNotice && <p role="status">{restoreNotice}</p>}
      {persistenceWarning && <p role="alert">{persistenceWarning}</p>}
      <button type="button" id="add" onClick={() => addItem('alder')}>Add</button>
      <button type="button" id="update" onClick={() => updateQuantity('alder', 4)}>Update</button>
      <button type="button" id="remove" onClick={() => removeItem('alder')}>Remove</button>
      <button type="button" id="clear" onClick={clearCart}>Clear</button>
    </>
  );
}

async function mountCart() {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => root.render(
    <StrictMode>
      <CartProvider><CartProbe /></CartProvider>
    </StrictMode>,
  ));
}

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-002 / AC-002: Read before reconciling in StrictMode. */
test('preserves available quantities and announces unavailable products under effect replay', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, '{"alder":2,"retired":1}');
  const read = jest.spyOn(Storage.prototype, 'getItem');
  const write = jest.spyOn(Storage.prototype, 'setItem');
  const remove = jest.spyOn(Storage.prototype, 'removeItem');

  await mountCart();

  expect(read).toHaveBeenCalledTimes(1);
  expect(write).toHaveBeenCalledTimes(1);
  expect(read.mock.invocationCallOrder[0]).toBeLessThan(write.mock.invocationCallOrder[0]);
  expect(write).toHaveBeenCalledWith(CART_STORAGE_KEY, '{"alder":2}');
  expect(remove).not.toHaveBeenCalled();
  expect(container.querySelector('[data-cart]').textContent)
    .toBe(`2:${BigInt(getProduct('alder').priceCents) * 2n}`);
  expect(container.querySelector('[role="status"]').textContent).toMatch(/Unavailable products/);
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-002 / AC-002: Empty reconciliations remove the key. */
test.each([
  '{"retired":1}', '{}', '{broken', 'null', '[]', '42', '{"alder":0}', '{"alder":"2"}',
  '{"alder":9007199254740992}', '{"alder":2,"retired":-1}',
])('clears an empty or unreadable saved cart: %s', async (snapshot) => {
  window.localStorage.setItem(CART_STORAGE_KEY, snapshot);

  await mountCart();

  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  expect(container.querySelector('[data-cart]').textContent).toBe('0:0');
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-002 / AC-003: Checkout clear persists before returning. */
test('clears synchronously and cannot replay an earlier edit after clear', async () => {
  const remove = jest.spyOn(Storage.prototype, 'removeItem');
  await mountCart();
  expect(remove).not.toHaveBeenCalled();

  await act(async () => {
    container.querySelector('#add').click();
    container.querySelector('#update').click();
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe('{"alder":4}');
    container.querySelector('#clear').click();
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  expect(container.querySelector('[data-cart]').textContent).toBe('0:0');
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-002 / AC-003: Failed writes preserve memory and warn. */
test('keeps edits in memory on failed set and clear, and clears the warning on retry', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, '{"alder":2}');
  await mountCart();
  const write = jest.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new Error('set blocked');
  });
  const remove = jest.spyOn(Storage.prototype, 'removeItem').mockImplementationOnce(() => {
    throw new Error('remove blocked');
  });

  await act(async () => container.querySelector('#update').click());
  expect(write).toHaveBeenCalledWith(CART_STORAGE_KEY, '{"alder":4}');
  expect(container.querySelector('[data-cart]').textContent).toMatch(/^4:/);
  expect(container.querySelector('[role="alert"]').textContent).toMatch(/older cart may return/);

  await act(async () => container.querySelector('#clear').click());
  expect(remove).toHaveBeenCalledWith(CART_STORAGE_KEY);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe('{"alder":2}');
  expect(container.querySelector('[data-cart]').textContent).toBe('0:0');
  expect(container.querySelector('[role="alert"]').textContent).toMatch(/older cart may return/);

  await act(async () => container.querySelector('#remove').click());
  expect(container.querySelector('[role="alert"]')).not.toBeNull();

  await act(async () => container.querySelector('#clear').click());
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-002 / AC-003: Read faults do not trigger cleanup. */
test('keeps an unread snapshot on get failure and recovers after an edit', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, '{"alder":2}');
  jest.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
    throw new Error('get blocked');
  });

  await mountCart();

  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe('{"alder":2}');
  expect(container.querySelector('[data-cart]').textContent).toBe('0:0');
  expect(container.querySelector('[role="alert"]')).not.toBeNull();

  await act(async () => container.querySelector('#add').click());
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe('{"alder":1}');
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-002 / AC-003: Adapter separates storage access faults. */
test('reports an inaccessible localStorage getter for both reads and writes', () => {
  jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new Error('access blocked');
  });

  expect(readCart()).toEqual({ status: 'storage-error', operation: 'access' });
  expect(saveCart({ alder: 1 })).toEqual({ status: 'storage-error', operation: 'access' });
});
