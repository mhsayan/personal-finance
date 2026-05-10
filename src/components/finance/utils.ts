import { format, isToday, isYesterday } from 'date-fns';
import { CurrencyCode, CURRENCY_MAP } from './store';

/**
 * Format a number as currency using Intl.NumberFormat.
 * Uses the currency code and locale from the store's currency map.
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'USD',
  symbol?: string,
): string {
  const currencyInfo = CURRENCY_MAP[currency];
  const formatted = new Intl.NumberFormat(currencyInfo.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'JPY' ? 0 : 0,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(amount);

  // If a custom symbol is provided, replace the default symbol
  if (symbol && symbol !== currencyInfo.symbol) {
    return formatted.replace(currencyInfo.symbol, symbol);
  }

  return formatted;
}

/**
 * Get a human-readable relative time string from a date string.
 * e.g., "Just now", "5m ago", "2h ago", "Yesterday", "3d ago", "Jan 15"
 */
export function getRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (isToday(date)) return `${diffHours}h ago`;
    if (isYesterday(date)) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return format(date, 'MMM d');
  } catch {
    return format(new Date(dateString), 'MMM d');
  }
}

/**
 * Get the account icon component name based on account type.
 */
export function getAccountIcon(type: string): string {
  switch (type) {
    case 'BANK': return 'Landmark';
    case 'CASH': return 'Banknote';
    case 'CREDIT_CARD': return 'CreditCard';
    default: return 'Wallet';
  }
}

/**
 * Get a human-readable label for an account type.
 */
export function getAccountTypeLabel(type: string): string {
  switch (type) {
    case 'BANK': return 'Bank Account';
    case 'CASH': return 'Cash';
    case 'CREDIT_CARD': return 'Credit Card';
    default: return 'Other';
  }
}
