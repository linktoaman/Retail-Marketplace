const wholeDollars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatUsdCents(cents) {
  if (typeof cents !== 'bigint' && !Number.isInteger(cents)) {
    throw new TypeError('USD cents must be an integer number or bigint');
  }

  const amount = BigInt(cents);
  const sign = amount < 0n ? '-' : '';
  const magnitude = amount < 0n ? -amount : amount;
  const dollars = wholeDollars.format(magnitude / 100n);
  const remainder = String(magnitude % 100n).padStart(2, '0');

  return `${sign}$${dollars}.${remainder}`;
}

export default formatUsdCents;
