import { expect, test } from '@playwright/test';
import { listingHeading, openCart, seedCart } from '../../support/cart-ui';
import {
  checkoutSeed, confirmation, confirmationNotice, enterDetails, expectCartContents, expectHorizontalOverflow,
  expectUnclipped, field, fields, form, proceed, returnToShopping, submit, type Field,
} from '../../support/checkout-ui';

const fixtures = checkoutSeed('FAC-005');
const cart = fixtures.cart('cart-mixed-three-units');
const invalid = fixtures.details('details-malformed-email');
const valid = fixtures.details('details-valid');

for (const layout of ['desktop', 'mobile'] as const) {
  const { width, height, expectedHorizontalOverflow, expectedClippedControls } = fixtures.viewport(layout);

  test(`The shopper can correct and finish checkout on ${layout}`, { tag: ['@FEAT-004', '@FAC-005'] }, async ({ page }) => {
    await test.step(`Given the shopper is using the ${layout} layout and Cart shows two Alder Air 13 laptops and one Meridian Studio 14`, async () => {
      await page.setViewportSize({ width, height });
      await seedCart(page, cart.snapshot);
      await openCart(page);
      await expectCartContents(page, fixtures, cart);
    });
    await test.step('When the shopper proceeds to checkout and submits fictitious details with an incorrectly formatted email', async () => {
      await proceed(page).click();
      await enterDetails(page, invalid.values);
      await submit(page).click();
    });
    await test.step('Then the email error is readable and the shopper can reach and use the form controls without clipping or horizontal page scrolling', async () => {
      const error = invalid.expectedErrors.email!;
      await expectUnclipped(form(page).getByText(error, { exact: true }), expectedClippedControls);
      await expect(field(page, 'email')).toHaveAccessibleDescription(error);
      await expectHorizontalOverflow(page, expectedHorizontalOverflow);
      for (const key of Object.keys(fields) as Field[]) {
        const control = field(page, key);
        await expect(control).toBeEditable();
        await expectUnclipped(control, expectedClippedControls);
        await control.click();
        await expect(control).toBeFocused();
      }
      await expectUnclipped(submit(page), expectedClippedControls);
      await submit(page).click({ trial: true });
    });
    await test.step('When the shopper corrects the email and submits again', async () => {
      await enterDetails(page, valid.values, ['email']);
      await submit(page).click();
    });
    await test.step('Then the mock confirmation is readable and Return to shopping is usable without clipping or horizontal page scrolling', async () => {
      await expectUnclipped(confirmation(page), expectedClippedControls);
      await expectUnclipped(confirmationNotice(page), expectedClippedControls);
      await expectUnclipped(returnToShopping(page), expectedClippedControls);
      await expectHorizontalOverflow(page, expectedHorizontalOverflow);
      await returnToShopping(page).click();
      await expect(listingHeading(page)).toBeVisible();
    });
  });
}
