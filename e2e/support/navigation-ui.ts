import { expect, type Locator, type Page } from '@playwright/test';
import type { CartItem } from './navigation-seed';

const productNames: Record<string, string> = { alder: 'Alder Air 13', meridian: 'Meridian Studio 14' };

export function productName(productId: string) {
  const name = productNames[productId];
  if (!name) throw new Error(`No storefront name for seeded product ${productId}`);
  return name;
}

export function main(page: Page) {
  return page.getByRole('main');
}

export function heading(page: Page, name: string | RegExp) {
  return main(page).getByRole('heading', { name, level: 1, exact: typeof name === 'string' });
}

export function cartLink(page: Page) {
  return page.getByRole('navigation', { name: 'Store' }).getByRole('link', { name: /^Cart\b/i });
}

export function listingLink(page: Page, path: string) {
  return page.getByRole('link', { name: /laptop|browse|shop|store/i })
    .and(page.locator(`a[href=${JSON.stringify(path)}]`));
}

export async function expectListing(page: Page) {
  await expect(main(page).getByRole('heading', { name: 'Shop laptops', exact: true })).toBeVisible();
}

export async function addSeedCart(page: Page, listingPath: string, items: CartItem[]) {
  for (const { productId, quantity } of items) {
    await page.goto(listingPath);
    await main(page).getByRole('link', { name: `View details for ${productName(productId)}`, exact: true }).click();
    const add = main(page).getByRole('button', { name: /add to cart/i });
    await expect(add, 'The storefront must support adding the seeded cart items').toBeEnabled();
    for (let count = 0; count < quantity; count += 1) await add.click();
  }
}

export function itemLine(region: Locator, productId: string) {
  return region.getByRole('row').or(region.getByRole('listitem')).or(region.getByRole('article'))
    .filter({ hasText: productName(productId) });
}

export async function expectItems(region: Locator, items: CartItem[]) {
  for (const { productId, quantity } of items) {
    const line = itemLine(region, productId);
    await expect(line, `Line for ${productName(productId)}`).toBeVisible();
    const control = line.getByRole('spinbutton').or(line.getByRole('combobox', { name: /quantity|qty/i }));
    const text = line.getByText(new RegExp(`(?:\\b(?:qty|quantity)\\s*[:×x]?\\s*|[×x]\\s*)${quantity}\\b|(?:^|\\s)${quantity}\\s*[×x](?:\\s|$)`, 'i'))
      .or(line.getByRole('cell', { name: String(quantity), exact: true }));
    await expect.poll(async () => {
      if (await control.count() === 1 && await control.isVisible()) return control.inputValue();
      return await text.first().isVisible() ? String(quantity) : null;
    }, { message: `Visible quantity for ${productName(productId)} should be ${quantity}` }).toBe(String(quantity));
  }
}

export const checkoutName = /checkout/i;
export const submitName = /submit|complete.*checkout|place.*order|confirm.*(?:checkout|order)/i;
export const successClaim = /^(?:your\s+)?(?:order (?:was |has been )?(?:placed|confirmed)|payment (?:was |has been )?(?:taken|received|processed)|thank you for your order)\b/i;

export async function expectNoEnabled(region: Locator, name: RegExp, path?: string) {
  let links = region.getByRole('link', { name });
  if (path) links = links.or(region.getByRole('link').and(region.locator(`a[href=${JSON.stringify(path)}]`)));
  const controls = links.or(region.getByRole('button', { name }));
  await expect.poll(async () => {
    const enabled = await Promise.all((await controls.all()).map(control => control.isEnabled()));
    return enabled.filter(Boolean).length;
  }).toBe(0);
}

const checkoutFields = [
  { label: /(?:full|shipping) name|^name\b/i, value: 'Sample Shopper' },
  { label: /e-?mail/i, value: 'shopper@example.test' },
  { label: /street|address line 1|^address\b/i, value: '42 Example Street' },
  { label: /city/i, value: 'Example City' },
  { label: /country/i, value: 'Canada' },
];

export async function expectReadyCheckout(page: Page, items: CartItem[]) {
  await expect(heading(page, /checkout/i)).toBeVisible();
  for (const { label } of checkoutFields) await expect(main(page).getByLabel(label)).toBeEditable();
  await expect(main(page).getByRole('button', { name: submitName })).toBeVisible();
  await expectItems(main(page), items);
}

export async function submitMockCheckout(page: Page) {
  for (const { label, value } of checkoutFields) {
    const field = main(page).getByLabel(label);
    await expect(field).toBeVisible();
    if (await field.evaluate(element => element.tagName === 'SELECT')) {
      await field.selectOption({ label: value });
    } else {
      await field.fill(value);
    }
  }
  await main(page).getByRole('button', { name: submitName }).click();
}
