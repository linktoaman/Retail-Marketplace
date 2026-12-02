import { expect, type Page } from '@playwright/test';
import { profileTest as test, removalScenario, removalTags, removalTitle } from '../../support/cart-profile';
import { cartLink, cartSeed, changeQuantity, checkout, expectBadge, expectEmpty, expectLines, expectSavedCart, main, money, openCart, seedCart, subtotal, total } from '../../support/cart-ui';
import { submitName } from '../../support/navigation-ui';

const criterion = 'FAC-002';
const tag = ['@FEAT-003', `@${criterion}`];
const fixtures = cartSeed(criterion);
const alder = fixtures.product('alder');
const meridian = fixtures.product('meridian');

test(removalTitle, { tag: removalTags }, removalScenario(criterion));

test('Refresh and browser restart restore the last quantity edit', { tag }, async ({ store }) => {
  const { page } = store;
  const original = fixtures.cart('cart-mixed-two-units');
  const edited = fixtures.cart('cart-mixed-three-units');
  let reopened: Page;
  await test.step('Given browser storage is working and Cart shows one Alder Air 13 and one Meridian Studio 14', async () => {
    await seedCart(page, original.snapshot);
    await openCart(page);
    await expectLines(page, fixtures, original);
    await expectSavedCart(page, original.snapshot);
  });
  await test.step('When the shopper increases the Alder Air 13 quantity to 2 and refreshes Cart', async () => {
    await changeQuantity(page, alder.name, 'Increase').click();
    await expectSavedCart(page, edited.snapshot);
    await page.reload();
  });
  await test.step('Then Cart shows two Alder Air 13 laptops and one Meridian Studio 14 with a total of $2,347.00', async () => {
    await expectLines(page, fixtures, edited);
    await expect(total(page, edited.expected.totalCents)).toBeVisible();
  });
  await test.step('When the shopper closes the browser and reopens Cart in the same profile at the same storefront', async () => {
    reopened = await store.restart();
    await openCart(reopened);
  });
  await test.step('Then Cart still shows two Alder Air 13 laptops and one Meridian Studio 14', async () => {
    await expectLines(reopened, fixtures, edited);
  });
  await test.step('And the Cart badge counts 3 units and the cart total is $2,347.00', async () => {
    await expectBadge(reopened, edited.expected.unitCount);
    await expect(total(reopened, edited.expected.totalCents)).toBeVisible();
  });
});

test('A saved cart uses current catalog prices', { tag }, async ({ store }) => {
  const { page } = store;
  const priceChange = fixtures.record('catalog-price-change');
  const saved = fixtures.cart(priceChange.cart);
  let reopened: Page;
  await test.step('Given the shopper saved two Alder Air 13 laptops and one Meridian Studio 14 when Alder Air 13 cost $649.00', async () => {
    const oldTotal = saved.expected.lines.reduce((sum, line) => sum + line.quantity * priceChange.previousPricesCents[line.productId], 0);
    expect(oldTotal).toBe(priceChange.previousTotalCents);
    await seedCart(page, saved.snapshot);
    await page.goto('/');
    await expectSavedCart(page, saved.snapshot);
  });
  await test.step('And Alder Air 13 now costs $699.00 and Meridian Studio 14 still costs $949.00', async () => {
    for (const product of [alder, meridian]) {
      const card = main(page).getByRole('article').filter({
        has: page.getByRole('heading', { name: product.name, exact: true }),
      });
      await expect(card.getByText(money(product.priceCents), { exact: true })).toBeVisible();
    }
  });
  await test.step('When the shopper reopens Cart in the same browser profile at the same storefront', async () => {
    reopened = await store.restart();
    await openCart(reopened);
  });
  await test.step('Then Cart restores both lines with their saved quantities', async () => {
    await expectLines(reopened, fixtures, saved);
  });
  await test.step('And the Alder Air 13 subtotal is $1,398.00 and the Meridian Studio 14 subtotal is $949.00', async () => {
    for (const line of saved.expected.lines) {
      await expect(subtotal(reopened, fixtures.product(line.productId).name, line.subtotalCents)).toBeVisible();
    }
  });
  await test.step('And the cart total is $2,347.00 instead of $2,247.00', async () => {
    await expect(total(reopened, saved.expected.totalCents)).toBeVisible();
    await expect(total(reopened, priceChange.previousTotalCents)).toHaveCount(0);
  });
});

test('Successful mock checkout clears the saved cart', { tag: [...tag, '@integrated'] }, async ({ store }) => {
  const { page } = store;
  const scenario = fixtures.record('mock-checkout-clear');
  const saved = fixtures.cart(scenario.initialCart);
  const empty = fixtures.cart(scenario.expectedCart);
  let reopened: Page;
  const fields = [
    [/^(?:full |shipping )?name\b/i, scenario.details.name],
    [/e-?mail/i, scenario.details.email],
    [/street|address line 1|^address\b/i, scenario.details.street],
    [/city/i, scenario.details.city],
    [/country/i, scenario.details.country],
  ] as const;

  await test.step('Given mock checkout is available and browser storage is working', async () => {
    await seedCart(page, saved.snapshot);
    await openCart(page);
    await expectSavedCart(page, saved.snapshot);
    await expect(checkout(page)).toBeVisible();
  });
  await test.step('And Cart shows two Alder Air 13 laptops and one Meridian Studio 14 saved for later', async () => {
    await expectLines(page, fixtures, saved);
  });
  await test.step('When the shopper completes mock checkout with valid fictitious details', async () => {
    await checkout(page).click();
    for (const [label, value] of fields) {
      const field = main(page).getByLabel(label);
      await expect(field, 'Mock checkout must expose the approved shopper fields').toBeVisible();
      if (await field.evaluate(element => element.tagName === 'SELECT')) await field.selectOption({ label: value });
      else await field.fill(value);
    }
    await main(page).getByRole('button', { name: submitName }).click();
  });
  await test.step('Then the store shows a simulated confirmation and the Cart badge counts 0 units', async () => {
    await expect(main(page).getByRole('heading', { name: /confirmation|checkout (?:complete|successful)/i })).toBeVisible();
    await expect(main(page).getByRole('heading', { name: 'Confirmation unavailable', exact: true })).toHaveCount(0);
    await expect(main(page)).toContainText(/simulat|no real order/i);
    await expectBadge(page, empty.expected.unitCount);
  });
  await test.step('And the saved cart is cleared', async () => {
    await expectSavedCart(page, empty.snapshot);
  });
  await test.step('When the shopper returns to Cart, refreshes, and later reopens it in the same browser profile', async () => {
    await cartLink(page).click();
    await expectEmpty(page);
    await expectSavedCart(page, empty.snapshot);
    await page.reload();
    await expectEmpty(page);
    await expectSavedCart(page, empty.snapshot);
    reopened = await store.restart();
    await openCart(reopened);
  });
  await test.step('Then Cart is empty on every visit and neither checked-out line returns', async () => {
    await expectEmpty(reopened);
    await expectSavedCart(reopened, empty.snapshot);
  });
});
