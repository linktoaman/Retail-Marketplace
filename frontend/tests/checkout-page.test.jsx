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
  window.localStorage.clear();
  globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  globalThis.TextEncoder = previousTextEncoder;
});

async function openStore(path) {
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
