import { expect, test } from '@playwright/test';
import { profileTest, removalScenario, removalTags, removalTitle } from '../../support/cart-profile';
import { addProduct, cartSeed, changeQuantity, expectBadge, expectLines, expectSavedCart, money, openCart, row, seedCart, subtotal, total } from '../../support/cart-ui';

const criterion = 'FAC-001';
const tag = ['@FEAT-003', `@${criterion}`];
const fixtures = cartSeed(criterion);
const alder = fixtures.product('alder');
const meridian = fixtures.product('meridian');

test('Adding the same laptop twice updates one line and counts both units', { tag }, async ({ page }) => {
  const empty = fixtures.cart('cart-empty');
  const added = fixtures.cart('cart-alder-two');
  await test.step('Given browser storage is working and the shopper has an empty cart', async () => {
    await seedCart(page, empty.snapshot);
    await page.goto('/');
    await expectBadge(page, empty.expected.unitCount);
    await expectSavedCart(page, empty.snapshot);
  });
  await test.step('When the shopper adds Alder Air 13 twice and opens Cart', async () => {
    await addProduct(page, alder.name, added.expected.unitCount);
  });
  await test.step('Then Cart shows one Alder Air 13 line with quantity 2 at $699.00 each', async () => {
    await expectLines(page, fixtures, added);
    await expect(row(page, alder.name).getByText(`${money(alder.priceCents)} each`, { exact: true })).toBeVisible();
  });
  await test.step('And the Cart badge counts 2 units', async () => {
    await expectBadge(page, added.expected.unitCount);
  });
  await test.step('And the line subtotal and cart total are both $1,398.00', async () => {
    await expect(subtotal(page, alder.name, added.expected.lines[0].subtotalCents)).toBeVisible();
    await expect(total(page, added.expected.totalCents)).toBeVisible();
  });
});

test('Quantity changes preserve whole units and recalculate the total', { tag }, async ({ page }) => {
  const original = fixtures.cart('cart-mixed-three-units');
  const increased = fixtures.cart('cart-mixed-four-units');
  const decreased = fixtures.cart('cart-mixed-two-units');
  await test.step('Given Cart shows two Alder Air 13 laptops and one Meridian Studio 14', async () => {
    await seedCart(page, original.snapshot);
    await openCart(page);
    await expectLines(page, fixtures, original);
  });
  await test.step('When the shopper increases the Alder Air 13 quantity to 3', async () => {
    await changeQuantity(page, alder.name, 'Increase').click();
  });
  await test.step('Then the Alder Air 13 subtotal is $2,097.00 and the Meridian Studio 14 subtotal is $949.00', async () => {
    await expectLines(page, fixtures, increased);
    for (const line of increased.expected.lines) {
      await expect(subtotal(page, fixtures.product(line.productId).name, line.subtotalCents)).toBeVisible();
    }
  });
  await test.step('And the Cart badge counts 4 units and the cart total is $3,046.00', async () => {
    await expectBadge(page, increased.expected.unitCount);
    await expect(total(page, increased.expected.totalCents)).toBeVisible();
  });
  await test.step('When the shopper decreases the Alder Air 13 quantity twice', async () => {
    await changeQuantity(page, alder.name, 'Decrease').click();
    await changeQuantity(page, alder.name, 'Decrease').click();
  });
  await test.step('Then the Alder Air 13 subtotal is $699.00 and the cart total is $1,648.00', async () => {
    await expect(subtotal(page, alder.name, decreased.expected.lines[0].subtotalCents)).toBeVisible();
    await expect(total(page, decreased.expected.totalCents)).toBeVisible();
  });
  await test.step('And the Cart badge counts 2 units', async () => {
    await expectBadge(page, decreased.expected.unitCount);
  });
  await test.step('And both lines show quantity 1 and cannot be decreased below 1', async () => {
    await expectLines(page, fixtures, decreased);
    for (const name of [alder.name, meridian.name]) {
      await expect(changeQuantity(page, name, 'Decrease')).toBeDisabled();
    }
  });
});

profileTest(removalTitle, { tag: removalTags }, removalScenario(criterion));
