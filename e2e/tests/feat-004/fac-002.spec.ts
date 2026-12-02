import { expect, test } from '@playwright/test';
import { browse, expectBadge, listingHeading, main, seedCart } from '../../support/cart-ui';
import {
  checkoutSeed, confirmation, enterDetails, expectCheckoutContents, expectErrors, expectValues, openCheckout, submit,
} from '../../support/checkout-ui';

const fixtures = checkoutSeed('FAC-002');
const cart = fixtures.cart('cart-mixed-three-units');
const empty = fixtures.cart('cart-empty');
const blank = fixtures.details('details-blank');
const invalid = fixtures.details('details-mixed-invalid');
const valid = fixtures.details('details-valid');
const tag = ['@FEAT-004', '@FAC-002'];

test('An empty cart cannot be submitted', { tag }, async ({ page }) => {
  await test.step('Given the shopper has an empty cart', async () => {
    await seedCart(page, empty.snapshot);
    await page.goto('/');
    await expectBadge(page, empty.expected.unitCount);
  });
  await test.step('When the shopper opens checkout directly', async () => {
    await openCheckout(page);
  });
  await test.step('Then checkout explains that items must be added before checking out', async () => {
    await expect(main(page).getByRole('heading', { name: 'Add items before checking out', exact: true })).toBeVisible();
  });
  await test.step('And there is no checkout submission control', async () => {
    await expect(submit(page)).toHaveCount(0);
    await expect(main(page).locator('button[type="submit"], form button:not([type]), input[type="submit"], input[type="image"]')).toHaveCount(0);
  });
  await test.step('When the shopper chooses Browse laptops', async () => {
    await browse(page).click();
  });
  await test.step('Then the laptop catalog opens', async () => {
    await expect(listingHeading(page)).toBeVisible();
  });
});

test('Submitting a blank form identifies each missing field', { tag }, async ({ page }) => {
  await test.step('Given the shopper opens checkout with two Alder Air 13 laptops and one Meridian Studio 14', async () => {
    await seedCart(page, cart.snapshot);
    await openCheckout(page);
    await expectCheckoutContents(page, fixtures, cart);
  });
  await test.step('When the shopper leaves all five fields blank and chooses Complete mock checkout', async () => {
    await expectValues(page, blank.values);
    await submit(page).click();
  });
  await test.step('Then each field shows its own required-field message', async () => {
    await expectErrors(page, blank.expectedErrors);
  });
  await test.step('And the fields stay blank and the cart still contains the same items and total', async () => {
    await expectValues(page, blank.values);
    await expectCheckoutContents(page, fixtures, cart);
  });
});

test('The shopper can correct invalid details and retry', { tag }, async ({ page }) => {
  await test.step('Given the shopper opens checkout with two Alder Air 13 laptops and one Meridian Studio 14', async () => {
    await seedCart(page, cart.snapshot);
    await openCheckout(page);
    await expectCheckoutContents(page, fixtures, cart);
  });
  await test.step('When the shopper leaves Name blank, enters an incorrectly formatted email, types only spaces in Street address, and fills City and Country with fictitious details', async () => {
    await enterDetails(page, invalid.values, ['email', 'street', 'city', 'country']);
    await expectValues(page, invalid.values);
  });
  await test.step('And the shopper chooses Complete mock checkout', async () => {
    await submit(page).click();
  });
  await test.step('Then Name and Street address each show a required-field message and Email shows a format message', async () => {
    await expectErrors(page, invalid.expectedErrors);
  });
  await test.step('And all five fields retain their values, including the spaces, and the cart items and total are unchanged', async () => {
    await expectValues(page, invalid.values);
    await expectCheckoutContents(page, fixtures, cart);
  });
  await test.step('When the shopper corrects only Name, Email, and Street address with valid fictitious details and submits again', async () => {
    await enterDetails(page, valid.values, ['name', 'email', 'street']);
    await submit(page).click();
  });
  await test.step('Then checkout shows the mock confirmation', async () => {
    await expect(confirmation(page)).toBeVisible();
  });
});
