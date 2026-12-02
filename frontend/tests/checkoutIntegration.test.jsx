/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { CART_STORAGE_KEY } from '../src/cart/cartStorage.js';

const savedCart = JSON.stringify({ alder: 2, meridian: 1 });
const validDetails = {
  Name: 'Integration Quartz Shopper',
  Email: 'integration-quartz@example.test',
  'Street address': '32 Integration Quartz Way',
  City: 'Integration Quartz City',
  Country: 'Integration Quartz Isles',
};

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

async function openStore(path) {
  const { MemoryRouter } = jest.requireActual('react-router');
  const { default: App } = jest.requireActual('../src/App.jsx');

  await act(async () => root.render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StrictMode>,
  ));
}

function find(selector) {
  return container.querySelector(selector);
}

function field(name) {
  return Array.from(container.querySelectorAll('form label'))
    .find((label) => label.textContent === name).control;
}

async function enterDetails(details) {
  const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  for (const [name, value] of Object.entries(details)) {
    const input = field(name);
    await act(async () => {
      set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
}

async function submitCheckout({ twice = false } = {}) {
  const form = find('form');
  const submit = () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await act(async () => {
    expect(submit()).toBe(false);
    if (twice) expect(submit()).toBe(false);
  });
}

async function click(selector) {
  await act(async () => find(selector).click());
}

function expectEmptyCart() {
  expect(find('nav a[href="/cart"]').getAttribute('aria-label')).toBe('Cart, 0 items');
  expect(find('main h2').textContent).toBe('Your cart is empty');
  expect(find('main a[href="/checkout"]')).toBeNull();
}

/** FEAT-004 / TASK-004 / AC-005: Corrects omitted, whitespace and malformed fields, then clears once. */
test('retains selections and raw input after failure and clears on corrected submission', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore('/checkout');
  const summary = find('.cart-summary').textContent;
  const invalidDetails = {
    ...validDetails,
    Name: '',
    Email: ' integration-quartz@example ',
    City: '   ',
  };
  await enterDetails(invalidDetails);
  const removeSnapshot = jest.spyOn(Storage.prototype, 'removeItem');

  await submitCheckout();

  expect(find('main h1').textContent).toBe('Checkout');
  expect(Array.from(container.querySelectorAll('[aria-invalid="true"]')))
    .toEqual(['Name', 'Email', 'City'].map(field));
  expect(document.activeElement).toBe(field('Name'));
  expect(Object.keys(invalidDetails).map((name) => field(name).value))
    .toEqual(Object.values(invalidDetails));
  expect(find('.cart-summary').textContent).toBe(summary);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedCart);
  expect(removeSnapshot).not.toHaveBeenCalled();

  const { Name, Email, City } = validDetails;
  await enterDetails({ Name, Email, City });
  expect(find('form [role="alert"]')).toBeNull();
  await submitCheckout({ twice: true });

  expect(find('main h1').textContent).toBe('Mock checkout complete');
  Object.values(validDetails).forEach((value) => {
    expect(find('main').textContent).not.toContain(value);
  });
  expect(removeSnapshot).toHaveBeenCalledTimes(1);
  expect(removeSnapshot).toHaveBeenCalledWith(CART_STORAGE_KEY);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  await click('nav a[href="/cart"]');
  expectEmptyCart();

  await act(async () => root.unmount());
  root = createRoot(container);
  await openStore('/cart');
  expectEmptyCart();
});

/** FEAT-004 / TASK-004 / AC-005: Guarded routes cannot confirm directly or submit an empty cart. */
test('guards direct confirmation and checkout with an empty cart', async () => {
  await openStore('/confirmation');
  expect(find('main h1').textContent).toBe('Confirmation unavailable');

  await act(async () => root.unmount());
  root = createRoot(container);
  await openStore('/checkout');
  expect(find('main h2').textContent).toBe('Add items before checking out');
  expect(find('form, main [type="submit"]')).toBeNull();
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
});

/** FEAT-004 / TASK-004 / AC-005: Leaving discards typed values and errors without changing the cart. */
test('reopens a blank form after leaving a failed attempt', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore('/checkout');
  await enterDetails({ 'Street address': validDetails['Street address'] });
  await submitCheckout();
  expect(find('form [role="alert"]')).not.toBeNull();

  await click('main a[href="/cart"]');
  await click('main a[href="/checkout"]');

  expect(Object.keys(validDetails).map((name) => field(name).value)).toEqual(['', '', '', '', '']);
  expect(find('form [role="alert"]')).toBeNull();
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedCart);
});

/** FEAT-004 / TASK-004 / AC-005: A storage-clear failure warns rather than claiming durable removal. */
test('clears the active cart and warns if the saved snapshot cannot be removed', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore('/checkout');
  await enterDetails(validDetails);
  jest.spyOn(Storage.prototype, 'removeItem').mockImplementationOnce(() => {
    throw new Error('Storage removal denied');
  });

  await submitCheckout();

  expect(find('main h1').textContent).toBe('Mock checkout complete');
  expect(find('main [role="alert"]').textContent).toMatch(/older cart may return/i);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedCart);
  await click('nav a[href="/cart"]');
  expectEmptyCart();
});
