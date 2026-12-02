import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cartHeading, lines, main, money, quantity, subtotal, total } from './cart-ui';

export const fields = {
  name: 'Name', email: 'Email', street: 'Street address', city: 'City', country: 'Country',
} as const;
export type Field = keyof typeof fields;
export type Values = Record<Field, string>;
type Details = { values: Values; expectedErrors: Partial<Values> };
type Cart = {
  snapshot: Record<string, number> | null;
  expected: {
    lines: { productId: string; quantity: number; subtotalCents: number }[];
    unitCount: number;
    totalCents: number;
  };
};
type Product = { id: string; name: string };
type Viewport = {
  width: number; height: number; expectedHorizontalOverflow: boolean; expectedClippedControls: boolean;
};

const seed = JSON.parse(readFileSync(resolve(__dirname, '../../frontend/e2e/fixtures/feat-004-mock-checkout.seed.json'), 'utf8')) as {
  records: Record<string, unknown>;
  scenarios: Record<string, string[]>;
};

export function checkoutSeed(facId: string) {
  function linked<Value>(key: string): Value {
    if (!seed.scenarios[facId]?.includes(key) || !seed.records[key]) {
      throw new Error(`Checkout seed record ${key} is not linked to ${facId}`);
    }
    return seed.records[key] as Value;
  }

  return {
    cart: (key: 'cart-mixed-three-units' | 'cart-empty') => linked<Cart>(key),
    details: (key: 'details-blank' | 'details-mixed-invalid' | 'details-malformed-email' | 'details-valid') => linked<Details>(key),
    viewport: (layout: 'desktop' | 'mobile') => linked<Viewport>(`viewport-${layout}`),
    product: (cart: Cart, productId: string) => {
      if (!cart.expected.lines.some(line => line.productId === productId) || !seed.records[productId]) {
        throw new Error(`Product ${productId} is not part of the seeded cart for ${facId}`);
      }
      return seed.records[productId] as Product;
    },
  };
}

type Fixtures = ReturnType<typeof checkoutSeed>;
const fieldKeys = Object.keys(fields) as Field[];
export const checkoutHeading = (page: Page) => main(page).getByRole('heading', { name: 'Checkout', exact: true });
export const form = (page: Page) => main(page).getByRole('form', { name: 'Fictitious contact and address' });
export const field = (page: Page, key: Field) => form(page).getByRole('textbox', { name: fields[key], exact: true });
export const submit = (page: Page) => main(page).getByRole('button', { name: 'Complete mock checkout', exact: true });
export const backToCart = (page: Page) => main(page).getByRole('link', { name: 'Back to cart', exact: true });
export const proceed = (page: Page) => main(page).getByRole('link', { name: 'Proceed to checkout', exact: true });
export const orderSummary = (page: Page) => main(page).getByRole('region', { name: 'Order summary', exact: true });
export const confirmation = (page: Page) => main(page).getByRole('heading', { name: 'Mock checkout complete', exact: true });
export const confirmationNotice = (page: Page) => main(page).getByText(/No real order was placed and no payment was taken\./i);
export const returnToShopping = (page: Page) => main(page).getByRole('link', { name: 'Return to shopping', exact: true });

export async function openCheckout(page: Page) {
  await page.goto('/checkout');
  await expect(checkoutHeading(page)).toBeVisible();
}

export async function enterDetails(page: Page, values: Values, keys = fieldKeys) {
  for (const key of keys) await field(page, key).fill(values[key]);
}

export async function expectValues(page: Page, values: Values) {
  for (const key of fieldKeys) await expect(field(page, key)).toHaveValue(values[key]);
}

export async function expectErrors(page: Page, errors: Partial<Values>) {
  for (const key of fieldKeys) {
    const message = errors[key];
    if (message) {
      await expect(form(page).getByText(message, { exact: true })).toBeVisible();
      await expect(field(page, key)).toHaveAccessibleDescription(message);
    } else {
      await expect(field(page, key)).not.toHaveAttribute('aria-invalid', 'true');
    }
  }
}

export async function expectCartContents(page: Page, fixtures: Fixtures, cart: Cart) {
  await expect(cartHeading(page)).toBeVisible();
  await expect(lines(page)).toHaveCount(cart.expected.lines.length);
  for (const line of cart.expected.lines) {
    const { name } = fixtures.product(cart, line.productId);
    await expect(quantity(page, name, line.quantity)).toBeVisible();
    await expect(subtotal(page, name, line.subtotalCents)).toBeVisible();
  }
  await expect(total(page, cart.expected.totalCents)).toBeVisible();
}

export async function expectCheckoutItems(page: Page, fixtures: Fixtures, cart: Cart) {
  const items = orderSummary(page).getByRole('listitem');
  await expect(items).toHaveCount(cart.expected.lines.length);
  for (const line of cart.expected.lines) {
    const { name } = fixtures.product(cart, line.productId);
    const label = `${name} · Quantity: ${line.quantity}`;
    const item = items.filter({ has: page.getByText(label, { exact: true }) });
    await expect(item.getByText(label, { exact: true })).toBeVisible();
    await expect(item.getByText(money(line.subtotalCents), { exact: true })).toBeVisible();
  }
}

export async function expectCheckoutTotal(page: Page, cart: Cart) {
  const summary = orderSummary(page);
  await expect(summary.getByText('Item total (USD)', { exact: true })).toBeVisible();
  await expect(summary.getByText(money(cart.expected.totalCents), { exact: true })).toBeVisible();
}

export async function expectCheckoutContents(page: Page, fixtures: Fixtures, cart: Cart) {
  await expectCheckoutItems(page, fixtures, cart);
  await expectCheckoutTotal(page, cart);
}

export async function expectUnclipped(locator: Locator, expectedClipped: boolean) {
  await expect(locator).toBeVisible();
  await locator.scrollIntoViewIfNeeded();
  await expect.poll(() => locator.evaluate(element => {
    const box = element.getBoundingClientRect();
    const viewport = document.documentElement;
    if (box.left < -1 || box.right > viewport.clientWidth + 1 || box.top < -1 || box.bottom > viewport.clientHeight + 1) return true;
    for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor === document.body || ancestor === viewport) continue;
      const bounds = ancestor.getBoundingClientRect();
      const style = getComputedStyle(ancestor);
      const left = bounds.left + ancestor.clientLeft;
      const top = bounds.top + ancestor.clientTop;
      if (style.overflowX !== 'visible' && (box.left < left - 1 || box.right > left + ancestor.clientWidth + 1)) return true;
      if (style.overflowY !== 'visible' && (box.top < top - 1 || box.bottom > top + ancestor.clientHeight + 1)) return true;
    }
    return false;
  }), { message: 'Element fits within the viewport and its clipping ancestors' }).toBe(expectedClipped);
}

export async function expectHorizontalOverflow(page: Page, expectedOverflow: boolean) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth,
  ), { message: 'Page-level horizontal overflow' }).toBe(expectedOverflow);
}
