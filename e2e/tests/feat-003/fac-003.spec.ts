import { expect, test } from '@playwright/test';
import { addProduct, askToRemove, cartSeed, changeQuantity, expectBadge, expectEmpty, expectLines, expectSavedCart, main, notice, openCart, seedCart, total, visitListingAndCart, warning } from '../../support/cart-ui';

const criterion = 'FAC-003';
const tag = ['@FEAT-003', `@${criterion}`];
const fixtures = cartSeed(criterion);
const alder = fixtures.product('alder');
const staleWarning = /older (?:saved )?cart may return/i;

for (const key of ['snapshot-corrupt', 'snapshot-invalid-quantity'] as const) {
  const example = fixtures.record(key);
  const empty = fixtures.cart(example.expectedCart);
  test.describe(example.problem, () => {
    test('An invalid saved cart is discarded when storage allows it', { tag }, async ({ page }) => {
      await test.step(`Given the saved cart contains ${example.problem} and browser storage can clear it`, async () => {
        await seedCart(page, example.rawSnapshot);
      });
      await test.step('When the shopper opens Cart', async () => {
        await openCart(page);
      });
      await test.step('Then Cart is empty, the badge counts 0 units, and a notice says the saved cart could not be read', async () => {
        await expectEmpty(page);
        await expectBadge(page, empty.expected.unitCount);
        await expect(notice(page, example.expectedNotice)).toBeVisible();
      });
      await test.step('And the invalid saved cart is discarded', async () => {
        await expectSavedCart(page, empty.snapshot);
      });
      await test.step('When the shopper refreshes Cart', async () => {
        await page.reload();
      });
      await test.step('Then Cart remains empty and the notice does not reappear', async () => {
        await expectEmpty(page);
        await expectSavedCart(page, empty.snapshot);
        await expect(notice(page, example.expectedNotice)).toHaveCount(0);
      });
    });
  });
}

test('Restore keeps available laptops and rewrites the saved cart', { tag }, async ({ page }) => {
  const scenario = fixtures.record('snapshot-missing-product');
  const reconciled = fixtures.cart(scenario.expectedCart);
  await test.step('Given the saved cart contains two Alder Air 13 laptops and three laptops no longer sold', async () => {
    await seedCart(page, scenario.snapshot);
  });
  await test.step('When the shopper opens Cart', async () => {
    await openCart(page);
  });
  await test.step('Then Cart shows only Alder Air 13 with quantity 2 and a total of $1,398.00', async () => {
    await expectLines(page, fixtures, reconciled);
    await expect(total(page, reconciled.expected.totalCents)).toBeVisible();
  });
  await test.step('And the Cart badge counts 2 units and a notice says unavailable products were removed', async () => {
    await expectBadge(page, reconciled.expected.unitCount);
    await expect(notice(page, scenario.expectedNotice)).toBeVisible();
  });
  await test.step('And the saved cart now contains only the two Alder Air 13 laptops', async () => {
    await expectSavedCart(page, reconciled.snapshot);
  });
  await test.step('When the shopper refreshes Cart', async () => {
    await page.reload();
  });
  await test.step('Then the same two units are restored and the notice does not reappear', async () => {
    await expectLines(page, fixtures, reconciled);
    await expectBadge(page, reconciled.expected.unitCount);
    await expect(notice(page, scenario.expectedNotice)).toHaveCount(0);
  });
});

test('A storage read failure does not prevent new cart edits', { tag }, async ({ page }) => {
  const failure = fixtures.record('storage-read-failure');
  const initial = fixtures.cart(failure.initialSavedCart);
  const empty = fixtures.cart(failure.expectedInitialCart);
  const edited = fixtures.cart(failure.expectedCartAfterEdits);
  await test.step('Given the browser can save changes but cannot read a saved cart containing Meridian Studio 14', async () => {
    await seedCart(page, initial.snapshot, failure.operation);
  });
  await test.step('When the shopper opens Cart', async () => {
    await openCart(page);
  });
  await test.step('Then Cart starts empty and warns that an older saved cart may return', async () => {
    await expectEmpty(page);
    await expectBadge(page, empty.expected.unitCount);
    await expect(warning(page)).toContainText(staleWarning);
  });
  await test.step('When the shopper adds Alder Air 13, increases its quantity to 2, and returns to the listing and back', async () => {
    await main(page).getByRole('link', { name: 'Browse laptops', exact: true }).click();
    await addProduct(page, alder.name);
    await changeQuantity(page, alder.name, 'Increase').click();
    await visitListingAndCart(page);
  });
  await test.step('Then Cart shows only two Alder Air 13 laptops with a total of $1,398.00', async () => {
    await expectLines(page, fixtures, edited);
    await expect(total(page, edited.expected.totalCents)).toBeVisible();
    await expectSavedCart(page, fixtures.cart(failure.expectedSavedCartAfterEdits).snapshot);
  });
});

test('A storage write failure leaves the edited quantity available in the current visit', { tag }, async ({ page }) => {
  const failure = fixtures.record('storage-write-failure');
  const initial = fixtures.cart(failure.initialSavedCart);
  const edited = fixtures.cart(failure.expectedCartAfterEdits);
  await test.step('Given Cart restores two Alder Air 13 laptops and browser storage rejects updates to the saved cart', async () => {
    await seedCart(page, initial.snapshot, failure.operation);
    await openCart(page);
    await expectLines(page, fixtures, initial);
  });
  await test.step('When the shopper increases the quantity to 3 and returns to the listing and back', async () => {
    await changeQuantity(page, alder.name, 'Increase').click();
    await visitListingAndCart(page);
  });
  await test.step('Then Cart shows 3 units with a total of $2,097.00', async () => {
    await expectLines(page, fixtures, edited);
    await expectBadge(page, edited.expected.unitCount);
    await expect(total(page, edited.expected.totalCents)).toBeVisible();
  });
  await test.step('And Cart warns that the edit was not saved and the older saved cart still contains 2 units', async () => {
    await expect(warning(page)).toContainText(/(?:not|could not be) (?:saved|updated)/i);
    await expectSavedCart(page, fixtures.cart(failure.expectedSavedCartAfterEdits).snapshot);
  });
});

test('A storage clear failure leaves the current cart empty and warns of stale saved items', { tag }, async ({ page }) => {
  const failure = fixtures.record('storage-clear-failure');
  const initial = fixtures.cart(failure.initialSavedCart);
  const empty = fixtures.cart(failure.expectedCartAfterEdits);
  await test.step('Given Cart restores two Alder Air 13 laptops and browser storage refuses to discard the saved cart', async () => {
    await seedCart(page, initial.snapshot, failure.operation);
    await openCart(page);
    await expectLines(page, fixtures, initial);
  });
  await test.step('When the shopper confirms removal of the Alder Air 13 line', async () => {
    await askToRemove(page, alder.name, 'Remove item');
  });
  await test.step('Then Cart is empty and the badge counts 0 units', async () => {
    await expectEmpty(page);
    await expectBadge(page, empty.expected.unitCount);
  });
  await test.step('And Cart warns that the older saved cart may return', async () => {
    await expect(warning(page)).toContainText(staleWarning);
  });
  await test.step('When the shopper returns to the listing and back without refreshing', async () => {
    await visitListingAndCart(page);
  });
  await test.step('Then Cart is still empty even though the saved cart still contains 2 units', async () => {
    await expectEmpty(page);
    await expectSavedCart(page, fixtures.cart(failure.expectedSavedCartAfterEdits).snapshot);
  });
});
