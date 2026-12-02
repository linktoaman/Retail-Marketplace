import { expect, test, type Page } from '@playwright/test';
import { navigationRecord } from '../../support/navigation-seed';
import {
  addSeedCart, checkoutName, expectListing, expectNoEnabled, expectReadyCheckout,
  heading, listingLink, main, submitMockCheckout, submitName, successClaim,
} from '../../support/navigation-ui';

const criterion = 'FAC-002';
const tags = ['@FEAT-002', '@FAC-002'];
const integrated = [...tags, '@integrated'];
const listing = navigationRecord(criterion, 'listing-route', 'route');
const product = navigationRecord(criterion, 'known-product-route', 'route');
const cart = navigationRecord(criterion, 'cart-route', 'route');
const checkout = navigationRecord(criterion, 'checkout-route', 'route');
const confirmation = navigationRecord(criterion, 'confirmation-route', 'route');
const { items } = navigationRecord(criterion, 'cart-with-laptops', 'cart');

async function emptyCart(page: Page) {
  await expect(heading(page, 'Cart')).toBeVisible();
  await expect(main(page).getByText(/cart is empty/i)).toBeVisible();
}

async function blockedCheckout(page: Page) {
  await expect(main(page).getByText(/(?:checkout|cart).*(?:empty|add|need)|(?:empty|add|need).*cart/i)).toBeVisible();
  const back = main(page).getByRole('link', { name: /(?:back|return) to (?:the )?cart/i });
  await expect(back).toBeVisible();
  await expect(back).toHaveAttribute('href', cart.path);
}

async function confirmationUnavailable(page: Page) {
  await expect(heading(page, 'Confirmation unavailable')).toBeVisible();
  await expect(listingLink(page, listing.path).filter({ visible: true }).first()).toBeEnabled();
}

for (const example of [
  { link: 'listing link', view: 'the laptop listing', path: listing.path, check: expectListing },
  { link: 'Alder Air 13 link', view: 'Alder Air 13 details', path: product.path,
    check: async (page: Page) => expect(heading(page, 'Alder Air 13')).toBeVisible() },
  { link: 'Cart link', view: 'the empty Cart', path: cart.path, check: emptyCart },
]) {
  test.describe(example.link, () => {
    test('Direct store links show the intended page on arrival and refresh', { tag: tags }, async ({ page }) => {
      await test.step('Given the shopper can access the store and has an empty cart', async () => {
        expect(navigationRecord(criterion, 'cart-empty', 'cart').items).toHaveLength(0);
        await page.goto(cart.path);
        await emptyCart(page);
      });
      await test.step(`When the shopper opens the ${example.link} directly`, async () => {
        await page.goto(example.path);
      });
      await test.step(`Then the store shows ${example.view}`, async () => {
        await expect(page).toHaveURL(url => url.pathname === example.path);
        await example.check(page);
      });
      await test.step('When the shopper refreshes the page', async () => {
        await page.reload();
      });
      await test.step(`Then the store still shows ${example.view}`, async () => {
        await expect(page).toHaveURL(url => url.pathname === example.path);
        await example.check(page);
      });
    });
  });
}

test('An authorized shopper with a saved cart can open and refresh Checkout', { tag: integrated }, async ({ page, context }) => {
  await test.step('Given the shopper can access the store and has two Alder Air 13 laptops and one Meridian Studio 14 saved in the cart', async () => {
    await addSeedCart(page, listing.path, items);
    await page.close();
  });
  const checkoutPage = await context.newPage();
  await test.step('When the shopper opens the Checkout link directly', async () => {
    await checkoutPage.goto(checkout.path);
  });
  await test.step('Then the checkout form and summary show a checkout ready for those items and quantities', async () => {
    await expect(checkoutPage).toHaveURL(url => url.pathname === checkout.path);
    await expectReadyCheckout(checkoutPage, items);
  });
  await test.step('When the shopper refreshes the page without submitting', async () => {
    await checkoutPage.reload();
  });
  await test.step('Then Checkout is still available with the same items and quantities', async () => {
    await expect(checkoutPage).toHaveURL(url => url.pathname === checkout.path);
    await expectReadyCheckout(checkoutPage, items);
  });
});

test('An empty cart cannot proceed to Checkout', { tag: tags }, async ({ page }) => {
  await test.step('Given the shopper can access the store and is viewing an empty Cart', async () => {
    expect(navigationRecord(criterion, 'cart-empty', 'cart').items).toHaveLength(0);
    await page.goto(cart.path);
    await emptyCart(page);
  });
  await test.step('Then Cart offers no enabled way to proceed to Checkout', async () => {
    await expectNoEnabled(page.locator('body'), checkoutName, checkout.path);
  });
  await test.step('When the shopper opens the Checkout link directly', async () => {
    await page.goto(checkout.path);
  });
  await test.step('Then the store explains why checkout cannot proceed and offers a way back to Cart', async () => {
    await blockedCheckout(page);
  });
  await test.step('And no checkout can be submitted', async () => {
    await expectNoEnabled(main(page), submitName);
    await expect.poll(async () => {
      const submits = await main(page).locator('button[type="submit"], input[type="submit"], form button:not([type])').all();
      return (await Promise.all(submits.map(submit => submit.isEnabled()))).filter(Boolean).length;
    }).toBe(0);
  });
  await test.step('When the shopper refreshes the page', async () => {
    await page.reload();
  });
  await test.step('Then checkout is still blocked and the way back to Cart remains available', async () => {
    await blockedCheckout(page);
    await expectNoEnabled(main(page), submitName);
  });
});

test('A fresh confirmation link cannot imply success', { tag: tags }, async ({ page }) => {
  await test.step('Given the shopper can access the store in a fresh session with no completed mock checkout', async () => {
    await page.goto(listing.path);
    await expectListing(page);
  });
  await test.step('When the shopper opens the confirmation link directly', async () => {
    await page.goto(confirmation.path);
  });
  await test.step('Then the store shows that confirmation is unavailable and offers a way back to the laptop listing', async () => {
    await confirmationUnavailable(page);
  });
  await test.step('And the store does not say that an order was placed or a payment was taken', async () => {
    await expect(main(page).getByText(successClaim)).toHaveCount(0);
  });
  await test.step('When the shopper refreshes the page', async () => {
    await page.reload();
  });
  await test.step('Then confirmation is still unavailable and the way back to the laptop listing remains available', async () => {
    await confirmationUnavailable(page);
  });
});

test('Completing mock checkout makes a simulated confirmation available', { tag: integrated }, async ({ page }) => {
  await test.step('Given the shopper can access the store and has items in the cart', async () => {
    await addSeedCart(page, listing.path, items);
  });
  await test.step('When the shopper submits mock checkout with valid fictitious details', async () => {
    await page.goto(checkout.path);
    await submitMockCheckout(page);
  });
  await test.step('Then the store shows a mock confirmation stating that no real order was placed and no payment was taken', async () => {
    await expect(page).toHaveURL(url => url.pathname === confirmation.path);
    await expect(heading(page, /confirmation|checkout (?:complete|successful)/i)).toBeVisible();
    await expect(heading(page, 'Confirmation unavailable')).toHaveCount(0);
    await expect(main(page)).toContainText(/no real order (?:was )?placed/i);
    await expect(main(page)).toContainText(/no payment (?:was )?taken/i);
  });
  await test.step('And the confirmation offers a way back to the laptop listing', async () => {
    await expect(listingLink(page, listing.path).filter({ visible: true }).first()).toBeEnabled();
  });
});

for (const example of [
  { link: 'an unknown store page link', message: 'that the page was not found', id: 'unknown-route' },
  { link: 'an unavailable laptop link', message: 'that the product was not found', id: 'unknown-product-route' },
]) {
  test.describe(example.link, () => {
    test('Unknown links offer a return to shopping', { tag: tags }, async ({ page }) => {
      const route = navigationRecord(criterion, example.id, 'route');
      const browse = main(page).getByRole('link', { name: 'Browse laptops', exact: true });
      const recovery = async () => {
        await expect(heading(page, route.expectedView!)).toBeVisible();
        await expect(browse).toBeVisible();
        await expect(browse).toHaveAttribute('href', route.recoveryPath!);
      };
      await test.step('Given the shopper can access the store', async () => {
        await page.goto(listing.path);
        await expectListing(page);
      });
      await test.step(`When the shopper opens ${example.link} directly`, async () => {
        await page.goto(route.path);
      });
      await test.step(`Then the store shows ${example.message} and offers a link to browse laptops`, recovery);
      await test.step('When the shopper refreshes the page', async () => {
        await page.reload();
      });
      await test.step('Then the same recovery page is shown', recovery);
      await test.step('When the shopper follows the browse link', async () => {
        await browse.click();
      });
      await test.step('Then the laptop listing is shown', async () => {
        await expect(page).toHaveURL(url => url.pathname === listing.path);
        await expectListing(page);
      });
    });
  });
}
