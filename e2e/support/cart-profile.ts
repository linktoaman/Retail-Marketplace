import { expect, test as base, type BrowserContext, type Page } from '@playwright/test';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { askToRemove, cartSeed, expectBadge, expectEmpty, expectLines, expectSavedCart, openCart, seedCart, total } from './cart-ui';

type Store = { page: Page; restart: () => Promise<Page> };
export const profileTest = base.extend<{ store: Store }>({
  store: async ({ playwright, baseURL, viewport }, use, testInfo) => {
    const temporary = resolve(__dirname, '../.tmp');
    mkdirSync(temporary, { recursive: true });
    const profile = mkdtempSync(join(temporary, 'cart-profile-'));
    let context: BrowserContext | undefined;
    let page: Page | undefined;
    let launch = 0;

    async function close() {
      if (!context) return;
      const active = context;
      context = undefined;
      const video = page?.video();
      await active.close();
      if (video) await testInfo.attach(`profile-${launch}-video`, { path: await video.path(), contentType: 'video/webm' });
    }

    async function start() {
      launch += 1;
      context = await playwright.chromium.launchPersistentContext(profile, {
        baseURL,
        viewport,
        headless: true,
        recordVideo: { dir: testInfo.outputPath(`profile-${launch}-video`) },
      });
      page = context.pages()[0] ?? await context.newPage();
      return page;
    }

    try {
      await use({ page: await start(), restart: async () => { await close(); return start(); } });
    } finally {
      try { await close(); } finally { rmSync(profile, { recursive: true, force: true }); }
    }
  },
});

export const removalTitle = 'Canceling removal keeps the line, but confirming the last removal clears the saved cart';
export const removalTags = ['@FEAT-003', '@FAC-001', '@FAC-002'];

export function removalScenario(facId: 'FAC-001' | 'FAC-002') {
  const fixtures = cartSeed(facId);
  const mixed = fixtures.cart('cart-mixed-three-units');
  const meridianOnly = fixtures.cart('cart-meridian-one');
  const empty = fixtures.cart('cart-empty');
  const alder = fixtures.product('alder');
  const meridian = fixtures.product('meridian');

  return async ({ store }: { store: Store }) => {
    const { page } = store;
    let reopened: Page;
    await profileTest.step('Given browser storage is working and Cart shows two Alder Air 13 laptops and one Meridian Studio 14', async () => {
      await seedCart(page, mixed.snapshot);
      await openCart(page);
      await expectLines(page, fixtures, mixed);
      await expectSavedCart(page, mixed.snapshot);
    });
    await profileTest.step('When the shopper asks to remove Alder Air 13 and cancels', async () => {
      await askToRemove(page, alder.name, 'Cancel');
    });
    await profileTest.step('Then both lines and quantities are unchanged, the badge counts 3 units, and the total is $2,347.00', async () => {
      await expectLines(page, fixtures, mixed);
      await expectBadge(page, mixed.expected.unitCount);
      await expect(total(page, mixed.expected.totalCents)).toBeVisible();
    });
    await profileTest.step('When the shopper asks again to remove Alder Air 13 and confirms', async () => {
      await askToRemove(page, alder.name, 'Remove item');
    });
    await profileTest.step('Then only one Meridian Studio 14 remains, the badge counts 1 unit, and the total is $949.00', async () => {
      await expectLines(page, fixtures, meridianOnly);
      await expectBadge(page, meridianOnly.expected.unitCount);
      await expect(total(page, meridianOnly.expected.totalCents)).toBeVisible();
    });
    await profileTest.step('When the shopper confirms removal of Meridian Studio 14', async () => {
      await askToRemove(page, meridian.name, 'Remove item');
    });
    await profileTest.step('Then Cart is empty and the badge counts 0 units', async () => {
      await expectEmpty(page);
      await expectBadge(page, empty.expected.unitCount);
    });
    await profileTest.step('And the saved cart is cleared', async () => {
      await expectSavedCart(page, empty.snapshot);
    });
    await profileTest.step('When the shopper refreshes and then reopens the store after restarting the same browser profile', async () => {
      await page.reload();
      await expectEmpty(page);
      await expectSavedCart(page, empty.snapshot);
      reopened = await store.restart();
      await openCart(reopened);
    });
    await profileTest.step('Then Cart is empty after each visit and neither removed line returns', async () => {
      await expectEmpty(reopened);
      await expectSavedCart(reopened, empty.snapshot);
    });
  };
}
