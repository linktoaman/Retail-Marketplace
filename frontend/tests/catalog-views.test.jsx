/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { expect, jest, test } from '@jest/globals';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { productPath } from '../src/routes.js';

/** ac0eb8152cd54300a96b09233c593b33 / TASK-003 / AC-004: Checks detail switching and recovery. */
test('replaces old details on an ID change and recovers from an unknown ID', async () => {
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  const previousTextEncoder = globalThis.TextEncoder;
  globalThis.TextEncoder ??= TextEncoder;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { Link, MemoryRouter } = jest.requireActual('react-router');
  const { default: App } = jest.requireActual('../src/App.jsx');
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(
        <StrictMode>
          <MemoryRouter initialEntries={[productPath('alder')]}>
            <Link to={productPath('northline')}>Switch product</Link>
            <Link to={productPath('missing-laptop')}>Open missing product</Link>
            <App />
          </MemoryRouter>
        </StrictMode>,
      );
    });

    const main = container.querySelector('main');
    expect(main.querySelector('h1').textContent).toBe('Alder Air 13');
    expect(main.querySelector('.product-price').textContent).toBe('$699.00');
    expect(main.querySelector('.product-specs').textContent).toContain('Intel Core i5');

    await act(async () => container.querySelector('a[href="/products/northline"]').click());

    expect(main.querySelector('h1').textContent).toBe('Northline Pro 16');
    expect(main.querySelector('.product-brand').textContent).toBe('Northline');
    expect(main.querySelector('.product-price').textContent).toBe('$1,299.00');
    expect(main.textContent).toContain('A roomy workstation for creative projects');
    expect(Array.from(main.querySelectorAll('.product-specs dd'), ({ textContent }) => textContent))
      .toEqual(['AMD Ryzen 7', '16 GB RAM', '1 TB SSD', '16″ 2.5K IPS', '4.2 lb']);
    expect(main.textContent).not.toContain('Alder Air 13');
    expect(main.textContent).not.toContain('Intel Core i5');

    await act(async () => container.querySelector('a[href="/products/missing-laptop"]').click());

    expect(main.querySelector('h1').textContent).toBe('Product not found');
    expect(main.querySelector('.product-specs')).toBeNull();
    expect(main.querySelector('button')).toBeNull();
    const recoveryLink = main.querySelector('a');
    expect(recoveryLink.textContent).toBe('Browse laptops');

    await act(async () => recoveryLink.click());

    expect(main.querySelector('.product-card h3').textContent).toBe('Alder Air 13');
  } finally {
    await act(async () => root.unmount());
    container.remove();
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
    globalThis.TextEncoder = previousTextEncoder;
  }
});
