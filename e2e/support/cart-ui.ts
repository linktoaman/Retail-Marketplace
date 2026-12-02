import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Snapshot = Record<string, number>;
type Cart = { snapshot: Snapshot | null; expected: {
  lines: { productId: string; quantity: number; subtotalCents: number }[];
  unitCount: number; totalCents: number;
} };
type Invalid = { problem: string; rawSnapshot: string; expectedCart: string; expectedNotice: string };
type Operation = 'getItem' | 'setItem' | 'removeItem';
type Failure = {
  operation: Operation; initialSavedCart: string; expectedInitialCart?: string;
  expectedCartAfterEdits: string; expectedSavedCartAfterEdits: string;
};
type Records = {
  'catalog-price-change': { cart: string; previousPricesCents: Snapshot; previousTotalCents: number };
  'mock-checkout-clear': { initialCart: string; expectedCart: string;
    details: Record<'name' | 'email' | 'street' | 'city' | 'country', string> };
  'snapshot-corrupt': Invalid;
  'snapshot-invalid-quantity': Invalid;
  'snapshot-missing-product': { snapshot: Snapshot; expectedCart: string; expectedNotice: string };
  'storage-read-failure': Failure & { expectedInitialCart: string };
  'storage-write-failure': Failure;
  'storage-clear-failure': Failure;
};

const seed = JSON.parse(readFileSync(resolve(__dirname, '../../frontend/e2e/fixtures/feat-003-shopping-cart.seed.json'), 'utf8')) as {
  storageKey: string; currency: string; records: Record<string, unknown>; scenarios: Record<string, string[]>;
};

export function cartSeed(facId: string) {
  function linked<Value>(key: string): Value {
    if (!seed.scenarios[facId]?.includes(key) || !seed.records[key]) {
      throw new Error(`Cart seed record ${key} is not linked to ${facId}`);
    }
    return seed.records[key] as Value;
  }

  return {
    cart: (key: string) => linked<Cart>(key),
    product: (key: string) => linked<{ id: string; name: string; priceCents: number }>(key),
    record: <Key extends keyof Records>(key: Key) => linked<Records[Key]>(key),
    viewport: (screen: 'desktop' | 'mobile') => linked<{ width: number; height: number; expectedHorizontalOverflow: boolean }>(`viewport-${screen}`),
  };
}

export const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: seed.currency }).format(cents / 100);

export async function seedCart(page: Page, snapshot: Snapshot | string | null, failure?: Operation) {
  const raw = typeof snapshot === 'string' || snapshot === null ? snapshot : JSON.stringify(snapshot);
  await page.addInitScript(({ key, raw, failure }) => {
    if (window.top !== window || !/^https?:$/.test(location.protocol)) return;
    const marker = `${key}:playwright-seeded`;
    if (sessionStorage.getItem(marker) === null) {
      if (raw === null) localStorage.removeItem(key);
      else localStorage.setItem(key, raw);
      sessionStorage.setItem(marker, 'yes');
    }
    if (failure) {
      const original = Storage.prototype[failure];
      Object.defineProperty(Storage.prototype, failure, {
        configurable: true,
        writable: true,
        value(this: Storage, requestedKey: string, ...args: string[]) {
          if (this === localStorage && requestedKey === key) {
            throw new DOMException(`Cart storage ${failure} rejected`, 'SecurityError');
          }
          return Reflect.apply(original, this, [requestedKey, ...args]);
        },
      });
    }
  }, { key: seed.storageKey, raw, failure });
}

export async function expectSavedCart(page: Page, snapshot: Snapshot | null) {
  await expect.poll(async () => {
    const raw = await page.evaluate(key => localStorage[key] ?? null, seed.storageKey);
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }, { message: 'Persisted cart snapshot' }).toEqual(snapshot);
}

export const main = (page: Page) => page.getByRole('main');
export const cartHeading = (page: Page) => main(page).getByRole('heading', { name: 'Cart', exact: true });
export const listingHeading = (page: Page) => main(page).getByRole('heading', { name: 'Find the laptop that fits your day' });
export const cartLink = (page: Page) => page.getByRole('navigation', { name: 'Store' }).getByRole('link', { name: /^Cart(?:,|$)/ });
export const checkout = (page: Page) => main(page).getByRole('link', { name: /checkout/i });
export const browse = (page: Page) => main(page).getByRole('link', { name: 'Browse laptops', exact: true });
export const lines = (page: Page) => main(page).getByRole('list', { name: 'Cart items' }).getByRole('listitem');
export const row = (page: Page, name: string) => lines(page).filter({ has: page.getByRole('link', { name, exact: true }) });
export const quantity = (page: Page, name: string, count: number) => row(page, name).getByText(`Quantity: ${count}`, { exact: true });
export const changeQuantity = (page: Page, name: string, direction: 'Increase' | 'Decrease') =>
  row(page, name).getByRole('button', { name: `${direction} quantity for ${name}`, exact: true });
export const remove = (page: Page, name: string) => row(page, name).getByRole('button', { name: `Remove ${name}`, exact: true });
export const subtotal = (page: Page, name: string, cents: number) => row(page, name).getByText(money(cents), { exact: true });
export const total = (page: Page, cents: number) => main(page).getByRole('region', { name: 'Cart summary' }).getByText(money(cents), { exact: true });
export const notice = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });
export const warning = (page: Page) => page.getByRole('alert');
export const detailsLink = (page: Page, name: string) => main(page).getByRole('link', { name: `View details for ${name}`, exact: true });

export async function expectBadge(page: Page, count: number) {
  await expect(cartLink(page)).toHaveAccessibleName(`Cart, ${count} ${count === 1 ? 'item' : 'items'}`);
  await expect(cartLink(page)).toHaveText(`Cart ${count}`, { useInnerText: true });
}

export async function expectEmpty(page: Page) {
  await expect(cartHeading(page)).toBeVisible();
  await expect(main(page).getByRole('heading', { name: 'Your cart is empty', exact: true })).toBeVisible();
  await expect(lines(page)).toHaveCount(0);
}

export async function expectLines(page: Page, fixtures: ReturnType<typeof cartSeed>, cart: Cart) {
  await expect(lines(page)).toHaveCount(cart.expected.lines.length);
  for (const { productId, quantity: count } of cart.expected.lines) {
    await expect(quantity(page, fixtures.product(productId).name, count)).toBeVisible();
  }
}

export async function openCart(page: Page) {
  await page.goto('/cart');
  await expect(cartHeading(page)).toBeVisible();
}

export async function askToRemove(page: Page, name: string, decision: 'Cancel' | 'Remove item') {
  await remove(page, name).click();
  const dialog = page.getByRole('dialog', { name: `Remove ${name}?`, exact: true });
  await dialog.getByRole('button', { name: decision, exact: true }).click();
  await expect(dialog).toBeHidden();
}

export async function addProduct(page: Page, name: string, count = 1) {
  await detailsLink(page, name).click();
  const add = main(page).getByRole('button', { name: 'Add to cart', exact: true });
  for (let unit = 0; unit < count; unit += 1) await add.click();
  await cartLink(page).click();
}

export async function visitListingAndCart(page: Page) {
  await main(page).getByRole('link', { name: 'Continue shopping', exact: true }).click();
  await expect(listingHeading(page)).toBeVisible();
  await cartLink(page).click();
  await expect(cartHeading(page)).toBeVisible();
}

export async function expectReachable(control: Locator) {
  await expect(control).toBeVisible();
  await control.scrollIntoViewIfNeeded();
  await expect(control).toBeInViewport({ ratio: 0.99 });
}

export async function expectHorizontalOverflow(page: Page, expected: boolean) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(expected);
}
