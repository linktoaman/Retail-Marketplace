/** @jest-environment jsdom */

import { TextEncoder } from 'node:util';

import { expect, jest, test } from '@jest/globals';
import { act } from 'react';

jest.mock('../src/styles.css', () => ({}));

async function traverseHistory(delta) {
  await act(() => new Promise((resolve) => {
    window.addEventListener('popstate', resolve, { once: true });
    window.history.go(delta);
  }));
}

/** eca0ca989e4c4b30ba49bf3dd4b908e4 / TASK-001 / AC-001: Verifies path links, title and focus. */
test('uses real paths and restores page context across storefront navigation', async () => {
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
    const heading = () => main.querySelector('h1');
    const activeLink = () => document.querySelector('nav [aria-current="page"]');
    const recoveryLink = main.querySelector('a');
    const brandLink = document.querySelector('.store-brand');
    const [laptopsLink, cartLink] = document.querySelectorAll('nav a');
    expect(heading().textContent).toBe('Page not found');
    expect(document.title).toBe('Page not found | Laptop Store');
    expect(recoveryLink.textContent).toBe('Browse laptops');
    expect(recoveryLink.getAttribute('href')).toBe('/');
    expect(brandLink.getAttribute('href')).toBe('/');
    expect(laptopsLink.getAttribute('href')).toBe('/');
    expect(cartLink.getAttribute('href')).toBe('/cart');
    expect(cartLink.textContent).toBe('Cart 0');
    expect(activeLink()).toBeNull();
    expect(document.querySelector('.skip-link').hash).toBe(`#${main.id}`);

    await act(async () => recoveryLink.click());

    expect(window.location.pathname).toBe('/');
    expect(heading().textContent).toBe('Find the laptop that fits your day');
    expect(main.querySelector('h2').textContent).toBe('Shop laptops');
    expect(document.title).toBe('Find the laptop that fits your day | Laptop Store');
    expect(document.activeElement).toBe(heading());
    expect(activeLink()).toBe(laptopsLink);

    const search = main.querySelector('input');
    const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    search.focus();
    await act(async () => {
      set.call(search, ' ');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(document.activeElement).toBe(search);

    const card = main.querySelector('.product-card');
    const productName = card.querySelector('h3').textContent;
    const detailsLink = card.querySelector('a');
    const detailsPath = detailsLink.getAttribute('href');
    expect(detailsPath).toMatch(/^\/products\/[^/]+$/);
    await act(async () => detailsLink.click());

    expect(window.location.pathname).toBe(detailsPath);
    expect(heading().textContent).toBe(productName);
    expect(document.title).toBe(`${productName} | Laptop Store`);
    expect(document.activeElement).toBe(heading());
    expect(activeLink()).toBeNull();
    const backLink = main.querySelector('a');
    expect(backLink.textContent).toBe('Back to laptops');
    expect(backLink.getAttribute('href')).toBe('/');
    await act(async () => backLink.click());
    expect(main.querySelector('input').value).toBe(' ');

    await traverseHistory(-1);
    expect(window.location.pathname).toBe(detailsPath);
    expect(document.title).toBe(`${productName} | Laptop Store`);
    expect(document.activeElement).toBe(heading());
    await traverseHistory(1);
    expect(window.location.pathname).toBe('/');
    expect(document.activeElement).toBe(heading());

    await act(async () => cartLink.click());
    expect(activeLink()).toBe(cartLink);
    expect(document.title).toBe('Cart | Laptop Store');
    expect(document.activeElement).toBe(heading());
    const continueLink = main.querySelector('a');
    expect(continueLink.textContent).toBe('Continue shopping');
    expect(continueLink.getAttribute('href')).toBe('/');
    expect(main.querySelector('[href="/checkout"]')).toBeNull();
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
