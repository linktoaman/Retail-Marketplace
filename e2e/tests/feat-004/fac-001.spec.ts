import { expect, test } from '@playwright/test';
import { openCart, seedCart } from '../../support/cart-ui';
import {
  backToCart, checkoutSeed, expectCartContents, expectCheckoutItems, expectCheckoutTotal,
  field, fields, form, orderSummary, proceed, type Field,
} from '../../support/checkout-ui';

const fixtures = checkoutSeed('FAC-001');
const cart = fixtures.cart('cart-mixed-three-units');

test('Checkout shows the same items and totals as Cart', { tag: ['@FEAT-004', '@FAC-001'] }, async ({ page }) => {
  await test.step('Given Cart shows two Alder Air 13 laptops and one Meridian Studio 14', async () => {
    await seedCart(page, cart.snapshot);
    await openCart(page);
    await expectCartContents(page, fixtures, cart);
  });
  await test.step('When the shopper chooses Proceed to checkout', async () => {
    await proceed(page).click();
  });
  await test.step('Then the summary matches Cart: two Alder Air 13 laptops for $1,398.00 and one Meridian Studio 14 for $949.00', async () => {
    await expectCheckoutItems(page, fixtures, cart);
  });
  await test.step('And the item total is $2,347.00 USD with no tax or shipping added', async () => {
    await expectCheckoutTotal(page, cart);
    await expect(orderSummary(page).getByText('Item prices only. No tax or shipping calculated.', { exact: true })).toBeVisible();
    await expect(orderSummary(page).getByText(/^\$[\d,]+\.\d{2}$/)).toHaveCount(cart.expected.lines.length + 1);
  });
  await test.step('And checkout asks the shopper to use fictitious details only', async () => {
    await expect(form(page).getByText(/use fictitious details only/i)).toBeVisible();
  });
  await test.step('And the only fields are Name, Email, Street address, City, and Country, all required', async () => {
    await expect(form(page).locator('input:not([type="hidden"], [type="submit"], [type="reset"], [type="button"]), select, textarea, [contenteditable="true"]')).toHaveCount(Object.keys(fields).length);
    for (const key of Object.keys(fields) as Field[]) {
      await expect(field(page, key)).toBeVisible();
      await expect(field(page, key)).toHaveJSProperty('required', true);
    }
  });
  await test.step('And there are no payment or postal code fields', async () => {
    await expect(page.getByLabel(/payment|card number|cardholder|expir|cvv|cvc|postal|zip/i)).toHaveCount(0);
  });
  await test.step('When the shopper chooses Back to cart', async () => {
    await backToCart(page).click();
  });
  await test.step('Then Cart still shows the same items, quantities, and total', async () => {
    await expectCartContents(page, fixtures, cart);
  });
});
