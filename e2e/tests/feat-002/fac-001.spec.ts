import { expect, test } from '@playwright/test';
import { navigationRecord } from '../../support/navigation-seed';
import { addSeedCart, cartLink, expectItems, expectListing, heading, main } from '../../support/navigation-ui';

const criterion = 'FAC-001';
const listing = navigationRecord(criterion, 'listing-route', 'route');
const product = navigationRecord(criterion, 'known-product-route', 'route');
const cart = navigationRecord(criterion, 'cart-route', 'route');
const checkout = navigationRecord(criterion, 'checkout-route', 'route');
const { items } = navigationRecord(criterion, 'cart-with-laptops', 'cart');

for (const screen of ['desktop', 'mobile']) {
  test.describe(screen, () => {
    test('Store links keep the cart intact on the return from Checkout', {
      tag: ['@FEAT-002', '@FAC-001', '@integrated'],
    }, async ({ page }) => {
      await test.step(`Given a shopper on a ${screen} screen has two Alder Air 13 laptops and one Meridian Studio 14 in their cart`, async () => {
        const { width, height } = navigationRecord(criterion, `viewport-${screen}`, 'previewViewport');
        await page.setViewportSize({ width, height });
        await addSeedCart(page, listing.path, items);
      });
      await test.step('And the shopper is on the laptop listing', async () => {
        await page.getByRole('navigation', { name: 'Store' }).getByRole('link', { name: 'Laptops', exact: true }).click();
        await expectListing(page);
      });
      await test.step('When the shopper follows the listing link for Alder Air 13', async () => {
        await main(page).getByRole('link', { name: 'View details for Alder Air 13', exact: true }).click();
      });
      await test.step('Then the Alder Air 13 details are shown', async () => {
        await expect(page).toHaveURL(url => url.pathname === product.path);
        await expect(heading(page, 'Alder Air 13')).toBeVisible();
      });
      await test.step('When the shopper follows the Cart link', async () => {
        await cartLink(page).click();
      });
      await test.step('Then Cart shows the two Alder Air 13 laptops and one Meridian Studio 14', async () => {
        await expect(page).toHaveURL(url => url.pathname === cart.path);
        await expect(heading(page, 'Cart')).toBeVisible();
        await expectItems(main(page), items);
      });
      await test.step('When the shopper follows the Checkout link', async () => {
        await main(page).getByRole('link', { name: /checkout/i }).click();
      });
      await test.step('Then Checkout is shown with the same items and quantities', async () => {
        await expect(page).toHaveURL(url => url.pathname === checkout.path);
        await expect(heading(page, /checkout/i)).toBeVisible();
        await expectItems(main(page), items);
      });
      await test.step('When the shopper follows the link back to Cart without submitting checkout', async () => {
        await main(page).getByRole('link', { name: /(?:back|return) to (?:the )?cart/i }).click();
      });
      await test.step('Then Cart still shows the same items and quantities', async () => {
        await expect(page).toHaveURL(url => url.pathname === cart.path);
        await expect(heading(page, 'Cart')).toBeVisible();
        await expectItems(main(page), items);
      });
    });
  });
}
