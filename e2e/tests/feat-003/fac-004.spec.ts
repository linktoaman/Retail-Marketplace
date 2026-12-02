import { expect, test } from '@playwright/test';
import { askToRemove, browse, cartSeed, changeQuantity, checkout, expectEmpty, expectHorizontalOverflow, expectLines, expectReachable, listingHeading, openCart, remove, row, seedCart, total } from '../../support/cart-ui';

const criterion = 'FAC-004';
const tag = ['@FEAT-003', `@${criterion}`];
const fixtures = cartSeed(criterion);
const alder = fixtures.product('alder');
const meridian = fixtures.product('meridian');

for (const screen of ['desktop', 'mobile'] as const) {
  const { width, height, expectedHorizontalOverflow } = fixtures.viewport(screen);
  test.describe(screen, () => {
    test('Populated Cart controls and totals fit on desktop and mobile', { tag }, async ({ page }) => {
      const initial = fixtures.cart('cart-mixed-three-units');
      const remaining = fixtures.cart('cart-meridian-one');
      await test.step(`Given a shopper on a ${screen} screen has two Alder Air 13 laptops and one Meridian Studio 14 in Cart`, async () => {
        await page.setViewportSize({ width, height });
        await seedCart(page, initial.snapshot);
      });
      await test.step('When the shopper opens Cart', async () => {
        await openCart(page);
      });
      await test.step('Then both rows, their quantity and removal controls, the $2,347.00 total, and the checkout link are reachable', async () => {
        await expectLines(page, fixtures, initial);
        for (const name of [alder.name, meridian.name]) {
          await expectReachable(row(page, name));
          await expectReachable(changeQuantity(page, name, 'Decrease'));
          await expectReachable(changeQuantity(page, name, 'Increase'));
          await changeQuantity(page, name, 'Increase').click({ trial: true });
          await expectReachable(remove(page, name));
          await remove(page, name).click({ trial: true });
        }
        await expectReachable(total(page, initial.expected.totalCents));
        await expectReachable(checkout(page));
        await checkout(page).click({ trial: true });
      });
      await test.step('And the page does not scroll horizontally', async () => {
        await expectHorizontalOverflow(page, expectedHorizontalOverflow);
      });
      await test.step('When the shopper confirms removal of Alder Air 13', async () => {
        await askToRemove(page, alder.name, 'Remove item');
      });
      await test.step('Then the Meridian Studio 14 row and its removal control remain usable', async () => {
        await expectLines(page, fixtures, remaining);
        await expectReachable(row(page, meridian.name));
        await expectReachable(remove(page, meridian.name));
        await remove(page, meridian.name).click({ trial: true });
      });
      await test.step('And the total is $949.00 and the checkout link remains reachable without horizontal scrolling', async () => {
        await expectReachable(total(page, remaining.expected.totalCents));
        await expectReachable(checkout(page));
        await checkout(page).click({ trial: true });
        await expectHorizontalOverflow(page, expectedHorizontalOverflow);
      });
    });

    test('Empty Cart offers a return to shopping on desktop and mobile', { tag }, async ({ page }) => {
      await test.step(`Given a shopper on a ${screen} screen has an empty cart`, async () => {
        await page.setViewportSize({ width, height });
        await seedCart(page, fixtures.cart('cart-empty').snapshot);
      });
      await test.step('When the shopper opens Cart', async () => {
        await openCart(page);
      });
      await test.step('Then Cart shows the empty message and offers Browse laptops but no checkout link', async () => {
        await expectEmpty(page);
        await expectReachable(browse(page));
        await expect(checkout(page)).toHaveCount(0);
      });
      await test.step('And the page does not scroll horizontally', async () => {
        await expectHorizontalOverflow(page, expectedHorizontalOverflow);
      });
      await test.step('When the shopper follows Browse laptops', async () => {
        await browse(page).click();
      });
      await test.step('Then the laptop listing is shown', async () => {
        await expect(listingHeading(page)).toBeVisible();
      });
    });
  });
}
