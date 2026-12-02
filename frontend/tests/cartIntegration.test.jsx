/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { CART_STORAGE_KEY, saveCart } from '../src/cart/cartStorage.js';
import formatUsdCents from '../src/catalog/money.js';
import { productPath, routes } from '../src/routes.js';

const persistenceWarning = /Cart storage was not updated.*older cart may return/;
let previousActEnvironment;
let previousTextEncoder;
let container;
let root;

beforeEach(() => {
  previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  previousTextEncoder = globalThis.TextEncoder;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.TextEncoder ??= TextEncoder;
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  window.localStorage.clear();
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  window.localStorage.clear();
  globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  globalThis.TextEncoder = previousTextEncoder;
});

async function mount(path) {
  const { MemoryRouter } = jest.requireActual('react-router');
  const { default: App } = jest.requireActual('../src/App.jsx');

  await act(async () => root.render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
    </StrictMode>,
  ));
}

function find(selector) {
  return container.querySelector(selector);
}

async function click(selector) {
  await act(async () => find(selector).click());
}

function savedCart() {
  return window.localStorage.getItem(CART_STORAGE_KEY);
}

function expectBadge(accessibleName) {
  expect(find('nav a[href="/cart"]').getAttribute('aria-label')).toBe(accessibleName);
}

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Hydrates and shares edits across routes. */
test('hydrates on the catalog, then shares product and cart edits with the header', async () => {
  saveCart({ alder: 2 });
  const write = jest.spyOn(Storage.prototype, 'setItem');

  await mount(routes.home);

  expectBadge('Cart, 2 items');
  expect(write).not.toHaveBeenCalled();
  await click('main a[href="/products/alder"]');
  await click('.product-add');
  expect(find('.product-cart-feedback [role="status"]').textContent).toContain('Quantity in cart: 3');
  expectBadge('Cart, 3 items');

  await click('.product-cart-feedback a[href="/cart"]');
  expect(find('.cart-quantity').textContent).toContain('Quantity: 3');
  await click('button[aria-label="Decrease quantity for Alder Air 13"]');
  expect(find('.cart-quantity').textContent).toContain('Quantity: 2');
  await click('nav a[href="/"]');
  expectBadge('Cart, 2 items');
  expect(JSON.parse(savedCart())).toEqual({ alder: 2 });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Reconciles IDs and reprices on restore. */
test('drops a retired product while using the surviving product’s changed catalog price', async () => {
  saveCart({ alder: 2, retired: 4 });
  const catalog = jest.requireActual('../src/catalog/catalog.js');
  const oldLookup = catalog.getProduct;
  const originalProduct = oldLookup('alder');
  const priceCents = originalProduct.priceCents + 1250;
  jest.spyOn(catalog, 'getProduct').mockImplementation((id) => (
    id === 'alder' ? { ...originalProduct, priceCents } : oldLookup(id)
  ));

  await mount(routes.cart);

  expect(find('.cart-notices [role="status"]').textContent).toMatch(/Unavailable products/);
  expect(find('.cart-lines').children).toHaveLength(1);
  expect(find('.cart-quantity').textContent).toContain('Quantity: 2');
  expect(find('.cart-line-info').textContent).toContain(`${formatUsdCents(priceCents)} each`);
  expect(find('.cart-total dd').textContent).toBe(formatUsdCents(BigInt(priceCents) * 2n));
  expectBadge('Cart, 2 items');
  expect(JSON.parse(savedCart())).toEqual({ alder: 2 });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Recovers from malformed stored data. */
test('recovers to an empty cart and lets the shopper start again', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, '{"alder":2,"meridian":"3"}');

  await mount(routes.cart);

  expect(find('.cart-empty h2').textContent).toBe('Your cart is empty');
  expect(find('.cart-notices [role="status"]').textContent).toMatch(/could not be read/);
  expect(find('.cart-warning')).toBeNull();
  expect(savedCart()).toBeNull();

  await click('.cart-empty a');
  await click('main a[href="/products/alder"]');
  await click('.product-add');
  expectBadge('Cart, 1 item');
  expect(JSON.parse(savedCart())).toEqual({ alder: 1 });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Warns on read errors without erasing data. */
test('keeps an unreadable-by-access snapshot intact until an explicit edit saves', async () => {
  saveCart({ alder: 2 });
  jest.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
    throw new DOMException('Read blocked', 'SecurityError');
  });

  await mount(productPath('alder'));

  expectBadge('Cart, 0 items');
  expect(find('[role="alert"]').textContent).toMatch(persistenceWarning);
  expect(JSON.parse(savedCart())).toEqual({ alder: 2 });

  await click('.product-add');
  expectBadge('Cart, 1 item');
  expect(find('[role="alert"]')).toBeNull();
  expect(JSON.parse(savedCart())).toEqual({ alder: 1 });
});

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Keeps failed writes and clears in memory. */
test('preserves live edits across views even when write and clear both fail', async () => {
  saveCart({ alder: 1 });
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage full', 'QuotaExceededError');
  });
  const clear = jest.spyOn(Storage.prototype, 'removeItem').mockImplementationOnce(() => {
    throw new DOMException('Clear blocked', 'SecurityError');
  });

  await mount(productPath('alder'));
  await click('.product-add');
  expectBadge('Cart, 2 items');
  expect(find('[role="alert"]').textContent).toMatch(persistenceWarning);

  await click('.product-cart-feedback a[href="/cart"]');
  await click('button[aria-label="Increase quantity for Alder Air 13"]');
  expectBadge('Cart, 3 items');
  expect(find('.cart-quantity').textContent).toContain('Quantity: 3');
  expect(find('[role="alert"]').textContent).toMatch(persistenceWarning);
  expect(JSON.parse(savedCart())).toEqual({ alder: 1 });

  const dialog = find('dialog');
  if (typeof dialog.showModal !== 'function') {
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; };
  }
  await click('button[aria-label="Remove Alder Air 13"]');
  await click('dialog button:last-child');

  expect(clear).toHaveBeenCalledWith(CART_STORAGE_KEY);
  expectBadge('Cart, 0 items');
  expect(find('.cart-empty h2').textContent).toBe('Your cart is empty');
  expect(find('[role="alert"]').textContent).toMatch(persistenceWarning);
  expect(JSON.parse(savedCart())).toEqual({ alder: 1 });
});
