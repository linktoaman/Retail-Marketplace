import { expect, test } from '@playwright/test';
import { expectSavedCart, main, seedCart } from '../../support/cart-ui';
import { watchCheckoutPrivacy } from '../../support/checkout-privacy';
import {
  backToCart, checkoutSeed, confirmation, enterDetails, expectCartContents, expectCheckoutContents,
  expectErrors, expectValues, openCheckout, proceed, submit,
} from '../../support/checkout-ui';

const fixtures = checkoutSeed('FAC-004');
const cart = fixtures.cart('cart-mixed-three-units');
const blank = fixtures.details('details-blank');
const invalid = fixtures.details('details-malformed-email');
const valid = fixtures.details('details-valid');
const tag = ['@FEAT-004', '@FAC-004'];

test('Checkout does not send or save the details the shopper types', { tag }, async ({ page }) => {
  let privacy: Awaited<ReturnType<typeof watchCheckoutPrivacy>> | undefined;
  const original = Object.values(invalid.values);
  const allValues = [...new Set([...original, ...Object.values(valid.values)])];

  try {
    await test.step('Given browser storage is working and the shopper opens checkout with a saved cart', async () => {
      await seedCart(page, cart.snapshot);
      await openCheckout(page);
      await expectSavedCart(page, cart.snapshot);
      await expectCheckoutContents(page, fixtures, cart);
      privacy = await watchCheckoutPrivacy(page);
    });
    await test.step('When the shopper enters fictitious details with an incorrectly formatted email', async () => {
      await enterDetails(page, invalid.values);
      await expectValues(page, invalid.values);
    });
    await test.step('Then no typed checkout value appears in any network request, browser address, or browser storage', async () => {
      await privacy!.expectNoExposure(original);
    });
    await test.step('When the shopper tries to submit', async () => {
      await submit(page).click();
    });
    await test.step('Then the email error appears without exposing any typed value in network requests, the browser address, or browser storage', async () => {
      await expectErrors(page, invalid.expectedErrors);
      await privacy!.expectNoExposure(original);
    });
    await test.step('When the shopper corrects the email and submits successfully', async () => {
      await enterDetails(page, valid.values, ['email']);
      await expectValues(page, valid.values);
      await submit(page).click();
    });
    await test.step('Then no original or corrected checkout value appears in any network request, browser address, or browser storage during correction or submission', async () => {
      await expect(confirmation(page)).toBeVisible();
      await privacy!.expectNoExposure(allValues);
    });
    await test.step('And the confirmation does not repeat the details', async () => {
      for (const value of allValues) await expect(main(page)).not.toContainText(value);
    });
  } finally {
    await privacy?.stop();
  }
});

test('Leaving or refreshing checkout discards unsent details', { tag }, async ({ page }) => {
  await test.step('Given browser storage is working and the shopper opens checkout with a saved cart', async () => {
    await seedCart(page, cart.snapshot);
    await openCheckout(page);
    await expectSavedCart(page, cart.snapshot);
    await expectCheckoutContents(page, fixtures, cart);
  });
  await test.step('When the shopper enters fictitious details, goes back to Cart, and returns to checkout', async () => {
    await enterDetails(page, valid.values);
    await expectValues(page, valid.values);
    await backToCart(page).click();
    await expectCartContents(page, fixtures, cart);
    await proceed(page).click();
  });
  await test.step('Then all five fields are blank and the cart items and total are unchanged', async () => {
    await expectValues(page, blank.values);
    await expectCheckoutContents(page, fixtures, cart);
  });
  await test.step('When the shopper enters fictitious details again and refreshes checkout before submitting', async () => {
    await enterDetails(page, valid.values);
    await expectValues(page, valid.values);
    await page.reload();
  });
  await test.step('Then all five fields are blank again and the cart items and total are unchanged', async () => {
    await expectValues(page, blank.values);
    await expectCheckoutContents(page, fixtures, cart);
  });
});
