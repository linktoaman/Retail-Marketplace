import { expect, test, type Page } from '@playwright/test';
import {
  browse, cartLink, expectBadge, expectEmpty, expectSavedCart, listingHeading, main, openCart, seedCart,
} from '../../support/cart-ui';
import {
  checkoutSeed, confirmation, confirmationNotice, enterDetails, expectCartContents,
  openCheckout, proceed, returnToShopping, submit,
} from '../../support/checkout-ui';

const fixtures = checkoutSeed('FAC-003');
const cart = fixtures.cart('cart-mixed-three-units');
const empty = fixtures.cart('cart-empty');
const valid = fixtures.details('details-valid');
const tag = ['@FEAT-004', '@FAC-003'];

async function completeCheckout(page: Page) {
  await enterDetails(page, valid.values);
  await submit(page).click();
  await expect(confirmation(page)).toBeVisible();
}

async function expectUnavailable(page: Page) {
  await expect(main(page).getByRole('heading', { name: 'Confirmation unavailable', exact: true })).toBeVisible();
  await expect(main(page).getByText('There is no checkout confirmation to display.', { exact: true })).toBeVisible();
  await expect(confirmation(page)).toHaveCount(0);
  await expect(confirmationNotice(page)).toHaveCount(0);
}

test('Completing mock checkout clears the saved cart', { tag }, async ({ page, context }) => {
  let reopened: Page;
  await test.step('Given browser storage is working and Cart has saved two Alder Air 13 laptops and one Meridian Studio 14', async () => {
    await seedCart(page, cart.snapshot);
    await openCart(page);
    await expectCartContents(page, fixtures, cart);
    await expectSavedCart(page, cart.snapshot);
  });
  await test.step('When the shopper completes checkout with valid fictitious details', async () => {
    await proceed(page).click();
    await completeCheckout(page);
  });
  await test.step('Then the confirmation says no real order was placed and no payment was taken', async () => {
    await expect(confirmationNotice(page)).toBeVisible();
  });
  await test.step('And the Cart badge shows zero items', async () => {
    await expectBadge(page, empty.expected.unitCount);
  });
  await test.step('When the shopper chooses Return to shopping and opens Cart from the laptop catalog', async () => {
    await returnToShopping(page).click();
    await expect(listingHeading(page)).toBeVisible();
    await cartLink(page).click();
  });
  await test.step('Then Cart is empty', async () => {
    await expectEmpty(page);
  });
  await test.step('When the shopper refreshes Cart and later reopens it in the same browser profile', async () => {
    await page.reload();
    reopened = await context.newPage();
    await openCart(reopened);
  });
  await test.step('Then Cart is empty after each visit and neither laptop returns', async () => {
    for (const visit of [page, reopened]) {
      await expectEmpty(visit);
      for (const { productId } of cart.expected.lines) {
        const { name } = fixtures.product(cart, productId);
        await expect(main(visit).getByText(name, { exact: true })).toHaveCount(0);
      }
    }
  });
});

test('Refreshing confirmation does not show success again', { tag }, async ({ page }) => {
  await test.step('Given the shopper has just completed mock checkout with valid fictitious details', async () => {
    await seedCart(page, cart.snapshot);
    await openCheckout(page);
    await completeCheckout(page);
  });
  await test.step('When the shopper refreshes confirmation', async () => {
    await page.reload();
  });
  await test.step('Then the page explains that confirmation is unavailable and does not show success', async () => {
    await expectUnavailable(page);
  });
  await test.step('And Browse laptops takes the shopper to the laptop catalog', async () => {
    await browse(page).click();
    await expect(listingHeading(page)).toBeVisible();
  });
});

test('A fresh confirmation link offers a way back to shopping', { tag }, async ({ page }) => {
  await test.step('Given the shopper is starting a fresh visit with an empty cart and has not completed checkout', async () => {
    await seedCart(page, empty.snapshot);
  });
  await test.step('When the shopper opens the confirmation link directly', async () => {
    await page.goto('/confirmation');
  });
  await test.step('Then the page explains that confirmation is unavailable and does not show success', async () => {
    await expectUnavailable(page);
    await expectBadge(page, empty.expected.unitCount);
  });
  await test.step('And Browse laptops takes the shopper to the laptop catalog', async () => {
    await browse(page).click();
    await expect(listingHeading(page)).toBeVisible();
  });
});
