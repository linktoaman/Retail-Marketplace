/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { CART_STORAGE_KEY } from '../src/cart/cartStorage.js';
import { productPath, routes } from '../src/routes.js';

let previousActEnvironment;
let previousTextEncoder;
let container;
let root;

beforeEach(() => {
  previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  previousTextEncoder = globalThis.TextEncoder;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.TextEncoder ??= TextEncoder;
  window.localStorage.clear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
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

async function click(element) {
  await act(async () => { element.click(); });
}

function expectCart(unitCount, total) {
  const navLink = find('nav a[href="/cart"]');
  expect(navLink.querySelector('span').textContent).toBe(unitCount);
  expect(navLink.getAttribute('aria-label'))
    .toBe(`Cart, ${unitCount} ${unitCount === '1' ? 'item' : 'items'}`);
  if (total !== undefined) {
    expect(find('.cart-total dd').textContent).toBe(total);
  }
}

function prepareDialog() {
  const dialog = find('dialog');
  if (typeof dialog.showModal !== 'function') {
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; };
  }
  return dialog;
}

/** FEAT-003 / TASK-003 / AC-004: Verifies edits, cancellation and empty recovery. */
test('keeps add feedback, badge, line subtotals and total consistent through cart edits', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ meridian: 1 }));
  await mount(productPath('alder'));

  const add = find('.product-add');
  await click(add);
  await click(add);
  expect(find('.product-cart-feedback [role="status"]').textContent)
    .toBe('Added Alder Air 13 to your cart. Quantity in cart: 2.');
  expectCart('3');
  await click(find('.product-cart-feedback a'));

  const dialog = prepareDialog();
  const alderRow = find('.cart-line a[href="/products/alder"]').closest('li');
  const meridianRemove = find('button[aria-label="Remove Meridian Studio 14"]');
  const alderRemove = alderRow.querySelector('.cart-remove');
  const increase = alderRow.querySelector('button[aria-label^="Increase"]');
  const decrease = alderRow.querySelector('button[aria-label^="Decrease"]');

  expect(alderRow.textContent).toContain('$699.00 each');
  expect(alderRow.textContent).toContain('Subtotal: $1,398.00');
  expect(find('button[aria-label="Decrease quantity for Meridian Studio 14"]').disabled).toBe(true);
  expectCart('3', '$2,347.00');
  expect(find('main a[href="/checkout"]').textContent).toBe('Proceed to checkout');

  await click(increase);
  expect(alderRow.textContent).toContain('Quantity: 3');
  expect(alderRow.textContent).toContain('Subtotal: $2,097.00');
  expect(find('.cart-status').textContent).toBe('Alder Air 13 quantity updated to 3.');
  expectCart('4', '$3,046.00');
  await click(decrease);
  expectCart('3', '$2,347.00');

  const beforeCancel = find('.cart-layout').textContent;
  const savedBeforeCancel = window.localStorage.getItem(CART_STORAGE_KEY);
  await click(alderRemove);
  expect(dialog.open).toBe(true);
  expect(dialog.textContent).toContain('Remove Alder Air 13?');
  expect(dialog.textContent).toContain('entire line (2 in your cart)');
  const cancel = dialog.querySelector('button');
  expect(document.activeElement).toBe(cancel);
  await click(cancel);
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(alderRemove);

  await click(alderRemove);
  await act(async () => {
    dialog.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
  });
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(alderRemove);
  expect(find('.cart-layout').textContent).toBe(beforeCancel);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedBeforeCancel);
  expectCart('3', '$2,347.00');

  await click(alderRemove);
  await click(dialog.querySelector('button:last-child'));
  expect(dialog.open).toBe(false);
  expect(alderRow.isConnected).toBe(false);
  expect(document.activeElement).toBe(meridianRemove);
  expectCart('1', '$949.00');

  await click(meridianRemove);
  await click(dialog.querySelector('button:last-child'));
  expectCart('0');
  expect(find('.cart-empty h2').textContent).toBe('Your cart is empty');
  const browse = find('.cart-empty a');
  expect(browse.textContent).toBe('Browse laptops');
  expect(browse.getAttribute('href')).toBe(routes.home);
  expect(document.activeElement).toBe(browse);
  expect(find('main a[href="/checkout"]')).toBeNull();
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
});

/** FEAT-003 / TASK-003 / AC-004: Verifies focus moves when a quantity control becomes disabled. */
test.each([
  ['Decrease', 'Increase', 2],
  ['Increase', 'Decrease', Number.MAX_SAFE_INTEGER - 1],
])('moves focus from %s to %s at the quantity boundary', async (direction, alternate, quantity) => {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ alder: quantity }));
  await mount(routes.cart);

  const button = find(`button[aria-label="${direction} quantity for Alder Air 13"]`);
  button.focus();
  await click(button);

  expect(button.disabled).toBe(true);
  expect(document.activeElement).toBe(
    find(`button[aria-label="${alternate} quantity for Alder Air 13"]`),
  );
});

/** FEAT-003 / TASK-003 / AC-004: Verifies exact counts and totals at the quantity limit. */
test('rejects adding past the line representation limit while keeping exact totals', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({
    alder: Number.MAX_SAFE_INTEGER,
    meridian: 2,
  }));
  await mount(productPath('alder'));

  await click(find('.product-add'));
  expect(find('.product-cart-feedback [role="status"]').textContent).toContain('limit');
  expect(find('.product-cart-feedback a')).toBeNull();
  expectCart('9007199254740993');
  await click(find('nav a[href="/cart"]'));
  expect(find('button[aria-label="Increase quantity for Alder Air 13"]').disabled).toBe(true);
  expectCart('9007199254740993', '$6,296,032,279,063,954,607.00');
});
