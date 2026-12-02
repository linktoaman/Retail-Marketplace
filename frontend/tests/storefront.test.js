/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { expect, jest, test } from '@jest/globals';
import { act } from 'react';

jest.mock('../src/styles.css', () => ({}));

test('boots on an unknown route and moves focus to the catalog after returning home', async () => {
  globalThis.TextEncoder ??= TextEncoder;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  document.body.innerHTML = '<div id="root"></div>';
  window.history.replaceState(null, '', '/unknown');
  const createRoot = jest.spyOn(jest.requireActual('react-dom/client'), 'createRoot');

  try {
    await act(async () => {
      jest.requireActual('../src/main.jsx');
    });

    const main = document.querySelector('main');
    const recoveryLink = main.querySelector('a');
    expect(main.querySelector('h1').textContent).toBe('Page not found');
    expect(recoveryLink.textContent).toBe('Back to laptops');
    expect(document.querySelector('.skip-link').hash).toBe(`#${main.id}`);

    await act(async () => {
      recoveryLink.click();
    });

    expect(window.location.pathname).toBe('/');
    expect(main.querySelector('h1').textContent).toBe('Find the laptop that fits your day');
    expect(main.querySelector('h2').textContent).toBe('Shop laptops');
    expect(document.activeElement).toBe(main);
  } finally {
    const root = createRoot.mock.results[0]?.value;
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    createRoot.mockRestore();
  }
});
