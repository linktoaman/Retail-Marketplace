/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { afterEach, expect, jest, test } from '@jest/globals';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { defaultFilters, filterProducts } from '../src/catalog/filters.js';

let root;

async function openStore(pathname = '/') {
  globalThis.TextEncoder ??= TextEncoder;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { BrowserRouter } = jest.requireActual('react-router');
  const { default: App } = jest.requireActual('../src/App.jsx');
  window.history.replaceState(null, '', pathname);
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  root = createRoot(container);

  await act(async () => {
    root.render(<BrowserRouter><App /></BrowserRouter>);
  });
}

afterEach(async () => {
  if (root) {
    await act(async () => root.unmount());
    root = undefined;
  }
  document.body.replaceChildren();
});

function field(label) {
  return Array.from(document.querySelectorAll('label'))
    .find(({ textContent }) => textContent === label).control;
}

function listedNames() {
  return Array.from(document.querySelectorAll('.product-card h3'), ({ textContent }) => textContent);
}

async function setSearch(value) {
  const input = field('Search by name');
  const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  await act(async () => {
    set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function select(label, value) {
  const control = field(label);

  await act(async () => {
    control.value = value;
    control.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

/** ac0eb8152cd54300a96b09233c593b33 / TASK-002 / AC-002: Intersects and resets live filters. */
test('shows both Alder laptops, then no laptops in the top band, then all six after reset', async () => {
  await openStore();
  const search = field('Search by name');
  search.focus();

  await setSearch('alder ');
  expect(document.activeElement).toBe(search);
  await select('Brand', 'Alder');
  await select('Price range (USD)', 'under-700');
  expect(listedNames()).toEqual(['Alder Air 13', 'Alder Go 14']);
  expect(document.querySelector('[role="status"]').textContent).toBe('2 laptops found');
  expect(document.querySelectorAll('.filter-chip')).toHaveLength(3);

  await select('Price range (USD)', '1000-and-up');
  expect(listedNames()).toEqual([]);
  expect(document.querySelector('.catalog-empty h3').textContent).toBe('No laptops found');
  await act(async () => document.querySelector('.catalog-empty button').click());

  expect(listedNames()).toHaveLength(6);
  expect(document.querySelector('[role="status"]').textContent).toBe('6 laptops found');
  expect(search.value).toBe('');
  expect(field('Brand').value).toBe('');
  expect(field('Price range (USD)').value).toBe('');
  expect(document.activeElement).toBe(search);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-002 / AC-002: Verifies exact cent boundaries. */
test.each([
  ['under-700', [69999]],
  ['700-to-999', [70000, 99999]],
  ['1000-and-up', [100000]],
])('matches only the cents in the %s price band', (priceBand, expected) => {
  const products = [69999, 70000, 99999, 100000].map((priceCents) => ({
    name: 'Alder Air', brand: 'Alder', priceCents,
  }));
  expect(filterProducts(products, { ...defaultFilters, priceBand }).map(
    ({ priceCents }) => priceCents,
  )).toEqual(expected);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-002 / AC-002: Search is literal and brand is exact. */
test('matches literal name text rather than patterns or other product fields', () => {
  const products = [
    { name: 'Demo [Air]', brand: 'Alder', priceCents: 45000 },
    { name: 'Demo Air', brand: 'Alder', priceCents: 45000 },
    { name: 'Demo [Air] 2', brand: 'Alder Labs', priceCents: 45000 },
    { name: 'Demo Pro', description: '[Air]', brand: 'Alder', priceCents: 45000 },
  ];
  const filters = { ...defaultFilters, search: ' [AIR] ', brand: 'Alder' };
  expect(filterProducts(products, filters)).toEqual([products[0]]);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-002 / AC-003: Verifies shared data and filter restore. */
test('shows the same price and specs on detail and restores criteria on the way back', async () => {
  await openStore();
  await setSearch(' pro ');
  await select('Brand', 'Northline');
  await select('Price range (USD)', '1000-and-up');
  expect(listedNames()).toEqual(['Northline Pro 16']);
  const card = document.querySelector('.product-card');
  const price = card.querySelector('.product-price').textContent;
  const detailLink = card.querySelector('[aria-label="View details for Northline Pro 16"]');
  expect(card.textContent).toContain('16″ screen · 16 GB RAM');

  await act(async () => detailLink.click());

  expect(document.querySelector('main h1').textContent).toBe('Northline Pro 16');
  expect(document.querySelector('.product-price').textContent).toBe(price);
  expect(price).toBe('$1,299.00');
  expect(Array.from(document.querySelectorAll('.product-specs dd'), ({ textContent }) => (
    textContent
  ))).toEqual(['AMD Ryzen 7', '16 GB RAM', '1 TB SSD', '16″ 2.5K IPS', '4.2 lb']);
  expect(document.querySelector('.product-add').disabled).toBe(true);

  await act(async () => document.querySelector('.product-page > a').click());

  expect(field('Search by name').value).toBe(' pro ');
  expect(field('Brand').value).toBe('Northline');
  expect(field('Price range (USD)').value).toBe('1000-and-up');
  expect(listedNames()).toEqual(['Northline Pro 16']);
  await act(async () => document.querySelector('[aria-label="Remove Search: pro filter"]').click());
  expect(listedNames()).toEqual(['Northline Pro 16', 'Northline Arc 14']);
});

/** ac0eb8152cd54300a96b09233c593b33 / TASK-002 / AC-003: Verifies unknown product recovery. */
test('offers recovery and no add action for an unknown product URL', async () => {
  await openStore('/products/unknown');

  expect(document.querySelector('main h1').textContent).toBe('Product not found');
  expect(document.querySelector('main button')).toBeNull();
  const recoveryLink = document.querySelector('main a');
  expect(recoveryLink.textContent).toBe('Browse laptops');
  await act(async () => recoveryLink.click());
  expect(listedNames()).toHaveLength(6);
});
