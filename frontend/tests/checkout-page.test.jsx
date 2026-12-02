/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { CART_STORAGE_KEY } from '../src/cart/cartStorage.js';
import { routes } from '../src/routes.js';

const savedCart = JSON.stringify({ alder: 2, meridian: 1 });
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

function HistoryControls() {
  const { useLocation, useNavigate } = jest.requireActual('react-router');
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();

  return (
    <div>
      <output id="location" data-state={JSON.stringify(state)}>{pathname}{search}{hash}</output>
      <button type="button" id="history-back" onClick={() => navigate(-1)}>Go back</button>
      <button type="button" id="history-forward" onClick={() => navigate(1)}>Go forward</button>
    </div>
  );
}

async function openStore(path, { showHistory = false } = {}) {
  const { MemoryRouter } = jest.requireActual('react-router');
  const { default: App } = jest.requireActual('../src/App.jsx');

  await act(async () => root.render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <App />
        {showHistory && <HistoryControls />}
      </MemoryRouter>
    </StrictMode>,
  ));
}

function find(selector) {
  return container.querySelector(selector);
}

function labels() {
  return Array.from(container.querySelectorAll('form label'));
}

function field(name) {
  return labels().find((label) => label.textContent === name).control;
}

async function edit(input, value) {
  const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  await act(async () => {
    set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit(form) {
  const event = new Event('submit', { bubbles: true, cancelable: true });
  await act(async () => { form.dispatchEvent(event); });
  expect(event.defaultPrevented).toBe(true);
}

async function enterValidDetails() {
  const entries = {
    Name: 'Example Shopper',
    Email: 'shopper@example.test',
    'Street address': '42 Imaginary Lane',
    City: 'Example City',
    Country: 'Example Islands',
  };
  for (const [name, value] of Object.entries(entries)) {
    await edit(field(name), value);
  }
}

function expectRecovery() {
  expect(find('main h1').textContent).toBe('Confirmation unavailable');
  expect(find('main a[href="/"]').textContent).toBe('Browse laptops');
}

/** FEAT-004 / TASK-002 / AC-002: Blocks empty checkout and offers recovery links. */
test('shows no form or submit control when opening checkout with an empty cart', async () => {
  await openStore(routes.checkout);

  expect(find('main h1').textContent).toBe('Checkout');
  expect(find('.page-intro p').textContent).toBe('Simulated purchase');
  expect(find('main a[href="/cart"]').textContent).toBe('Back to cart');
  expect(find('main h2').textContent).toBe('Add items before checking out');
  expect(find('main a[href="/"]').textContent).toBe('Browse laptops');
  expect(find('main form, main [type="submit"]')).toBeNull();
});

/** FEAT-004 / TASK-002 / AC-002: Checks cart parity and the five required fictitious fields. */
test('matches the cart summary and shows a local-only simulation form', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore(routes.cart);

  const cartLines = Array.from(container.querySelectorAll('.cart-line'), (line) => [
    `${line.querySelector('h2').textContent} · ${line.querySelector('.cart-quantity span').textContent}`,
    line.querySelector('.cart-line-footer strong').textContent,
  ]);
  expect(cartLines).toHaveLength(2);
  const cartTotal = find('.cart-total dd').textContent;
  await act(async () => { find('main a[href="/checkout"]').click(); });

  const checkoutLines = Array.from(container.querySelectorAll('.cart-summary-items li'), (line) => [
    line.querySelector('span').textContent,
    line.querySelector('strong').textContent,
  ]);
  expect(checkoutLines).toEqual(cartLines);
  expect(find('.cart-total dt').textContent).toBe('Item total (USD)');
  expect(find('.cart-total dd').textContent).toBe(cartTotal);
  expect(find('form h2').textContent).toBe('Fictitious contact and address');
  expect(find('.checkout-notice').textContent.replace(/\s+/g, ' ')).toBe(
    'This is a simulation. Use fictitious details only. Your entries are not saved or sent, and no payment is taken.',
  );

  const form = find('form');
  expect(labels().map((label) => label.textContent))
    .toEqual(['Name', 'Email', 'Street address', 'City', 'Country']);
  expect(Array.from(form.elements).map((control) => control.type))
    .toEqual(['text', 'text', 'text', 'text', 'text', 'submit']);
  expect(labels().every((label) => label.control.required)).toBe(true);
  expect(field('Email').inputMode).toBe('email');
  expect(form.getAttribute('autocomplete')).toBe('off');
  expect(form.hasAttribute('action')).toBe(false);
  expect(form.noValidate).toBe(true);
  expect(form.querySelector('button').textContent).toBe('Complete mock checkout');
});

/** FEAT-004 / TASK-002 / AC-003: Checks error text, focus, raw values, and cart preservation. */
test('keeps the cart and raw entries intact while correcting invalid fields', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore(routes.checkout);

  const entries = {
    Name: '  Sample Shopper  ',
    Email: ' example.test ',
    'Street address': ' 42 Imaginary Lane ',
    City: '   ',
    Country: ' Example Islands ',
  };
  for (const [name, value] of Object.entries(entries)) {
    await edit(field(name), value);
  }
  const email = field('Email');
  const city = field('City');
  const summary = find('.cart-summary').textContent;

  await submit(find('form'));

  expect(document.activeElement).toBe(email);
  expect(find('form [role="alert"]').textContent).toBe('Correct the marked fields before continuing.');
  expect(email.getAttribute('aria-invalid')).toBe('true');
  expect(city.getAttribute('aria-invalid')).toBe('true');
  expect(document.getElementById(email.getAttribute('aria-describedby')).textContent)
    .toContain('Enter a valid email format');
  expect(document.getElementById(city.getAttribute('aria-describedby')).textContent)
    .toBe('Enter a fictitious city.');
  expect(labels().map((label) => label.control.value)).toEqual(Object.values(entries));
  expect(find('.cart-summary').textContent).toBe(summary);
  expect(find('nav a[href="/cart"]').getAttribute('aria-label')).toBe('Cart, 3 items');
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedCart);

  await edit(email, ' shopper@example.test ');
  expect(email.hasAttribute('aria-invalid')).toBe(false);
  expect(email.hasAttribute('aria-describedby')).toBe(false);
  expect(city.getAttribute('aria-invalid')).toBe('true');
  expect(document.activeElement).toBe(email);

  await submit(find('form'));
  expect(document.activeElement).toBe(city);
  await edit(city, ' Example City ');
  expect(city.hasAttribute('aria-invalid')).toBe(false);
  expect(find('form [role="alert"]')).toBeNull();
  expect(labels().map((label) => label.control.value)).toEqual(Object.values({
    ...entries,
    Email: ' shopper@example.test ',
    City: ' Example City ',
  }));
  expect(find('.cart-summary').textContent).toBe(summary);
});

/** FEAT-004 / TASK-003 / AC-004: Checks one clear, safe confirmation, and reload/history recovery. */
test('clears a valid cart once and only confirms the current visit', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore(routes.cart, { showHistory: true });
  await act(async () => find('main a[href="/checkout"]').click());
  await enterValidDetails();
  const remove = jest.spyOn(Storage.prototype, 'removeItem');
  const form = find('form');

  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith(CART_STORAGE_KEY);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  expect(find('#location').textContent).toBe('/confirmation');
  expect(find('#location').dataset.state).toBe('null');
  expect(find('main h1').textContent).toBe('Mock checkout complete');
  expect(find('main').textContent).toContain('Mock confirmation');
  expect(find('main').textContent).toContain(
    'No real order was placed and no payment was taken. Your cart is now empty.',
  );
  expect(find('main').textContent).not.toMatch(/Shopper|example\.test|Imaginary|Example City|Islands/);
  expect(find('main a[href="/"]').textContent).toBe('Return to shopping');
  expect(find('nav a[href="/cart"]').getAttribute('aria-label')).toBe('Cart, 0 items');

  await act(async () => find('#history-back').click());
  expect(find('.cart-empty h2').textContent).toBe('Your cart is empty');
  await act(async () => find('#history-forward').click());
  expectRecovery();

  await act(async () => root.unmount());
  root = createRoot(container);
  await openStore(routes.confirmation);
  expectRecovery();
});

/** FEAT-004 / TASK-003 / AC-004: Checks direct recovery without clearing a saved cart. */
test('offers recovery on a direct visit with a saved cart', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore(routes.confirmation);

  expectRecovery();
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedCart);
  expect(find('nav a[href="/cart"]').getAttribute('aria-label')).toBe('Cart, 3 items');
});

/** FEAT-004 / TASK-003 / AC-004: Checks in-memory completion and the warning after failed removal. */
test('confirms in memory while warning that the older saved cart may return', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore(routes.checkout);
  await enterValidDetails();
  const remove = jest.spyOn(Storage.prototype, 'removeItem').mockImplementationOnce(() => {
    throw new Error('remove blocked');
  });

  await submit(find('form'));

  expect(remove).toHaveBeenCalledWith(CART_STORAGE_KEY);
  expect(find('main h1').textContent).toBe('Mock checkout complete');
  expect(find('.cart-warning[role="alert"]').textContent).toMatch(/older cart may return/);
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedCart);
  await act(async () => find('nav a[href="/cart"]').click());
  expect(find('.cart-empty h2').textContent).toBe('Your cart is empty');
  expect(find('.cart-warning[role="alert"]')).not.toBeNull();
});

/** FEAT-004 / TASK-003 / AC-004: Checks that abandoning an invalid attempt leaves no form data. */
test('starts blank after leaving an invalid checkout for Cart', async () => {
  window.localStorage.setItem(CART_STORAGE_KEY, savedCart);
  await openStore(routes.checkout);
  await edit(field('Name'), 'Example Shopper');
  await submit(find('form'));
  expect(find('form [role="alert"]')).not.toBeNull();

  await act(async () => find('main a[href="/cart"]').click());
  await act(async () => find('main a[href="/checkout"]').click());

  expect(labels().map((label) => label.control.value)).toEqual(['', '', '', '', '']);
  expect(find('form [role="alert"]')).toBeNull();
  expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(savedCart);
});
