const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// Prices are kept in whole cents, so 0.1 + 0.2 never shows as 0.30000000000000004.
export const toCents = (price) => Math.round(price * 100);
export const formatCents = (cents) => usd.format(cents / 100);
