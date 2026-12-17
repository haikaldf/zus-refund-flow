/**
 * Inside the app, every amount is a whole number of minor units (sen for MYR), so sums are exact.
 * The API sends and receives decimals. Convert at that boundary and nowhere else.
 */

function decimalPlaces(currency: string): number {
  const { maximumFractionDigits } = new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
  }).resolvedOptions()
  return maximumFractionDigits ?? 2
}

export function toMinorUnits(amount: number, currency: string): number {
  return Math.round(amount * 10 ** decimalPlaces(currency))
}

export function toDecimal(minorUnits: number, currency: string): number {
  return minorUnits / 10 ** decimalPlaces(currency)
}

/**
 * Formats minor units the way the country writes them, e.g. "RM 13.90". An order has both a
 * currency and a country, so it can be passed as it is.
 */
export function formatMoney(
  minorUnits: number,
  { currency, country }: { currency: string; country: string },
): string {
  return new Intl.NumberFormat(`en-${country}`, { style: 'currency', currency }).format(
    toDecimal(minorUnits, currency),
  )
}
