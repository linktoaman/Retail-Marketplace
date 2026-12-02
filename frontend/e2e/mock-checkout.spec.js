import { mkdir } from 'node:fs/promises';

import { chromium, devices, expect, test } from '@playwright/test';

import { CART_STORAGE_KEY } from '../src/cart/cartStorage.js';

const keptProduct = 'Alder Air 13';
const removedProduct = 'Meridian Studio 14';
const details = {
  Name: 'Journey004Opal Shopper',
  Email: 'journey004amber@example.test',
  'Street address': '64 Journey004Jade Lane',
  City: 'Journey004Pearl City',
  Country: 'Journey004Coral Isles',
};
const malformedEmail = 'journey004agate@example';
const abandonedName = 'Journey004Onyx Draft';

async function openProfile(profilePath, baseURL, device, visit) {
  const { viewport, screen, userAgent, deviceScaleFactor, isMobile, hasTouch } = device;
  const context = await chromium.launchPersistentContext(profilePath, {
    baseURL, viewport, screen, userAgent, deviceScaleFactor, isMobile, hasTouch,
  });
  try {
    const [page] = context.pages();
    await visit(page ?? await context.newPage(), context);
  } finally {
    await context.close();
  }
}

function observeBrowser(page, context) {
  const requests = [];
  const navigations = [];
  const logs = [];
  const sockets = [];

  context.on('request', (request) => {
    requests.push({
      method: request.method(),
      type: request.resourceType(),
      url: request.url(),
      body: request.postData(),
    });
  });
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url());
  });
  page.on('console', (message) => {
    logs.push(message.text());
    message.args().forEach((argument) => {
      logs.push(argument.jsonValue().catch(() => null));
    });
  });
  page.on('pageerror', (error) => logs.push(error.stack ?? error.message));
  page.on('websocket', (socket) => sockets.push(socket.url()));

  return { requests, navigations, logs, sockets };
}

function expectNoMarkers(value) {
  const text = JSON.stringify(value).replace(/(?:%[0-9a-f]{2})+/gi, (encoded) => {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return encoded;
    }
  });
  expect(text).not.toMatch(/journey004(?:opal|amber|jade|pearl|coral|agate|onyx)/i);
}

async function expectPrivateBrowserState(page, context, path, cart) {
  const state = await page.evaluate(async () => ({
    path: `${window.location.pathname}${window.location.search}${window.location.hash}`,
    history: window.history.state,
    local: { ...window.localStorage },
    session: { ...window.sessionStorage },
    databases: await window.indexedDB.databases(),
    caches: await window.caches.keys(),
  }));
  const cookies = await context.cookies();
  expect(state.path).toBe(path);
  expect(state.history?.usr ?? null).toBeNull();
  expectNoMarkers({ ...state, cookies });
  expect(state.local).toEqual(cart ? { [CART_STORAGE_KEY]: JSON.stringify(cart) } : {});
  expect(state.session).toEqual({});
  expect(state.databases).toEqual([]);
  expect(state.caches).toEqual([]);
  expect(cookies).toEqual([]);
}

async function expectPrivateTraffic({ requests, navigations, logs, sockets }) {
  expectNoMarkers({ requests, navigations, logs: await Promise.all(logs) });
  expect(sockets).toEqual([]);
  expect(requests.filter(({ method, type, body }) => (
    method !== 'GET' || body !== null || ['fetch', 'xhr', 'ping'].includes(type)
  ))).toEqual([]);
}

function checkoutForm(page) {
  return page.getByRole('form', { name: 'Fictitious contact and address' });
}

async function expectBlankForm(form) {
  for (const label of Object.keys(details)) {
    await expect(form.getByLabel(label, { exact: true })).toHaveValue('');
  }
  await expect(form.getByRole('alert')).toHaveCount(0);
}

async function addProduct(page, productName) {
  await page.getByRole('link', { name: `View details for ${productName}`, exact: true }).click();
  await expect(page.getByRole('heading', { name: productName, level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  await expect(page.getByText(`Added ${productName} to your cart. Quantity in cart: 1.`))
    .toBeVisible();
}

async function expectEmptyCart(page) {
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cart, 0 items', exact: true })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Cart items' })).toHaveCount(0);
}

for (const deviceName of ['Desktop Chrome', 'Pixel 7']) {
  /** FEAT-004 / TASK-004 / AC-005: Runs JOURNEY-001 and observes checkout privacy and clearing. */
  test(`JOURNEY-001 completes privately and durably on ${deviceName}`, async (
    { baseURL }, testInfo,
  ) => {
    const device = devices[deviceName];
    const profilePath = testInfo.outputPath('checkout-profile');
    await mkdir(profilePath, { recursive: true });

    await openProfile(profilePath, baseURL, device, async (page, context) => {
      const observed = observeBrowser(page, context);
      await page.goto('/');
      const search = page.getByRole('searchbox', { name: 'Search by name' });
      const brand = page.getByLabel('Brand', { exact: true });
      const keptDetails = page.getByRole('link', { name: `View details for ${keptProduct}` });
      const removedDetails = page.getByRole('link', { name: `View details for ${removedProduct}` });
      await search.fill('alder air');
      await expect(keptDetails).toBeVisible();
      await expect(removedDetails).toHaveCount(0);
      await brand.selectOption('Meridian');
      await expect(page.getByRole('heading', { name: 'No laptops found' })).toBeVisible();
      await page.getByRole('button', { name: 'Clear search and filters' }).click();
      await expect(search).toHaveValue('');
      await expect(brand).toHaveValue('');
      await expect(removedDetails).toBeVisible();

      await addProduct(page, keptProduct);
      await page.getByRole('link', { name: 'Back to laptops' }).click();
      await addProduct(page, removedProduct);
      await page.getByRole('link', { name: 'View cart', exact: true }).click();
      const cartItems = page.getByRole('list', { name: 'Cart items' });
      await expect(cartItems.getByRole('listitem')).toHaveCount(2);
      await page.getByRole('button', { name: `Increase quantity for ${keptProduct}` }).click();
      await expect(page.getByRole('group', { name: `Quantity for ${keptProduct}` }))
        .toContainText('Quantity: 2');
      await page.getByRole('button', { name: `Remove ${removedProduct}`, exact: true }).click();
      await page.getByRole('dialog', { name: `Remove ${removedProduct}?` })
        .getByRole('button', { name: 'Remove item', exact: true }).click();
      await expect(cartItems.getByRole('listitem')).toHaveCount(1);
      await expect(cartItems.getByRole('link', { name: removedProduct })).toHaveCount(0);

      const proceed = page.getByRole('link', { name: 'Proceed to checkout' });
      const form = checkoutForm(page);
      const selectedCart = { alder: 2 };
      await proceed.click();
      await expectBlankForm(form);
      const requestsBeforeTyping = observed.requests.length;
      await form.getByLabel('Name', { exact: true }).fill(abandonedName);
      await expectPrivateBrowserState(page, context, '/checkout', selectedCart);
      await page.getByRole('link', { name: 'Back to cart' }).click();
      await expect(cartItems.getByRole('link', { name: keptProduct })).toBeVisible();
      await proceed.click();
      await expectBlankForm(form);

      const invalidDetails = { ...details, Email: malformedEmail };
      for (const [label, value] of Object.entries(invalidDetails)) {
        await form.getByLabel(label, { exact: true }).fill(value);
      }
      await expectPrivateBrowserState(page, context, '/checkout', selectedCart);
      const submit = form.getByRole('button', { name: 'Complete mock checkout' });
      await submit.click();
      await expect(form.getByRole('alert')).toContainText('Correct the marked fields');
      await expect(form.getByLabel('Email', { exact: true })).toBeFocused();
      for (const [label, value] of Object.entries(invalidDetails)) {
        await expect(form.getByLabel(label, { exact: true })).toHaveValue(value);
      }
      const summary = page.getByRole('region', { name: 'Order summary' });
      await expect(summary).toContainText(`${keptProduct} · Quantity: 2`);
      await expect(summary).not.toContainText(removedProduct);
      await expectPrivateBrowserState(page, context, '/checkout', selectedCart);

      await form.getByLabel('Email', { exact: true }).fill(details.Email);
      await expect(form.getByRole('alert')).toHaveCount(0);
      await expectPrivateBrowserState(page, context, '/checkout', selectedCart);
      await submit.click();
      await expect(page.getByRole('heading', { name: 'Mock checkout complete' })).toBeVisible();
      expectNoMarkers(await page.getByRole('main').innerText());
      await expectPrivateBrowserState(page, context, '/confirmation', null);

      await page.goBack();
      await expectEmptyCart(page);
      await expectPrivateBrowserState(page, context, '/cart', null);
      await page.goForward();
      await expect(page.getByRole('heading', { name: 'Confirmation unavailable' })).toBeVisible();
      await expectPrivateBrowserState(page, context, '/confirmation', null);
      await page.getByRole('link', { name: 'Cart, 0 items', exact: true }).click();
      await expectEmptyCart(page);
      expect(observed.requests.slice(requestsBeforeTyping)).toEqual([]);

      await page.reload();
      await expectEmptyCart(page);
      await expectPrivateBrowserState(page, context, '/cart', null);
      await expectPrivateTraffic(observed);
    });

    await openProfile(profilePath, baseURL, device, async (page, context) => {
      const observed = observeBrowser(page, context);
      await page.goto('/cart');
      await expectEmptyCart(page);
      await expectPrivateBrowserState(page, context, '/cart', null);

      await page.getByRole('link', { name: 'Browse laptops', exact: true }).click();
      await addProduct(page, removedProduct);
      await page.getByRole('link', { name: 'View cart', exact: true }).click();
      await page.getByRole('link', { name: 'Proceed to checkout' }).click();
      await expectBlankForm(checkoutForm(page));
      await expectPrivateBrowserState(page, context, '/checkout', { meridian: 1 });
      await expectPrivateTraffic(observed);
    });
  });
}
