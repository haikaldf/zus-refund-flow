/**
 * Staff and customer talk about the order in the customer's local time, so times use the order's
 * country and not the browser's setting. Add a line per country. A country with several time zones
 * needs the store's time zone from the API instead.
 */
const TIME_ZONES: Record<string, string> = {
  BN: 'Asia/Brunei',
  MY: 'Asia/Kuala_Lumpur',
  PH: 'Asia/Manila',
  SG: 'Asia/Singapore',
  TH: 'Asia/Bangkok',
}

/** Always includes the time zone, e.g. "26 Oct 2026, 9:15 am GMT+8". */
export function formatOrderTime(isoTime: string, country: string): string {
  return new Intl.DateTimeFormat(`en-${country}`, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone: TIME_ZONES[country] ?? 'UTC',
  }).format(new Date(isoTime))
}
