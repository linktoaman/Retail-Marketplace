import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { chromium, expect, test } from '@playwright/test';

const productName = 'Alder Air 13';
const cartStorageKey = 'laptop-store-cart-v1';

async function openProfile(profilePath, baseURL, visit) {
  const context = await chromium.launchPersistentContext(profilePath, { baseURL });
  try {
    const [page] = context.pages();
    await visit(page ?? await context.newPage());
  } finally {
    await context.close();
  }
}

async function expectQuantity(page, quantity) {
  const cartItems = page.getByRole('list', { name: 'Cart items' });
  await expect(cartItems.getByRole('link', { name: productName })).toBeVisible();
  await expect(cartItems.getByRole('group', { name: `Quantity for ${productName}` }))
    .toContainText(`Quantity: ${quantity}`);
  await expect(page.getByRole('link', { name: `Cart, ${quantity} items`, exact: true }))
    .toBeVisible();
}

async function expectEmptyCart(page) {
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cart, 0 items', exact: true })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Cart items' })).toHaveCount(0);
}

/** 36d79ee9640844c2bbfa83be9a0afa7a / TASK-004 / AC-005: Relaunches the same profile without seeding. */
test('JOURNEY-002 restores an edited cart after restart and never restores its removed line', async (
  { baseURL }, testInfo,
) => {
  await mkdir(testInfo.outputDir, { recursive: true });
  const profilePath = await mkdtemp(join(testInfo.outputDir, 'chromium-profile-'));

  try {
    await openProfile(profilePath, baseURL, async (page) => {
      await page.goto('/');
      await page.getByRole('link', { name: `View details for ${productName}` }).click();
      await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
      await page.getByRole('link', { name: 'View cart', exact: true }).click();
      const increase = page.getByRole('button', { name: `Increase quantity for ${productName}` });
      await increase.click();
      await increase.click();
      await expectQuantity(page, 3);

      await page.reload();
      await expectQuantity(page, 3);
    });

    await openProfile(profilePath, baseURL, async (page) => {
      await page.goto('/');
      await page.getByRole('link', { name: 'Cart, 3 items', exact: true }).click();
      await expectQuantity(page, 3);

      await page.getByRole('button', { name: `Remove ${productName}`, exact: true }).click();
      const dialog = page.getByRole('dialog', { name: `Remove ${productName}?`, exact: true });
      await dialog.getByRole('button', { name: 'Remove item', exact: true }).click();
      await expectEmptyCart(page);
      await page.getByRole('link', { name: 'Browse laptops', exact: true }).click();
      await expect(page.getByRole('link', { name: `View details for ${productName}` })).toBeVisible();
      await page.getByRole('link', { name: 'Cart, 0 items', exact: true }).click();
      await expectEmptyCart(page);
    });

    await openProfile(profilePath, baseURL, async (page) => {
      await page.goto('/cart');
      const snapshot = await page.evaluate((key) => window.localStorage.getItem(key), cartStorageKey);
      expect(snapshot).toBeNull();
      await expectEmptyCart(page);
    });
  } finally {
    await rm(profilePath, { recursive: true, force: true });
  }
});
