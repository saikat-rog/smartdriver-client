export const MONTHLY_INCOME_RANGES = {
  'under-15000': 'Under ₹15,000',
  '15000-24999': '₹15,000–₹24,999',
  '25000-49999': '₹25,000–₹49,999',
  '50000-74999': '₹50,000–₹74,999',
  '75000-99999': '₹75,000–₹99,999',
  '100000-plus': '₹1,00,000 and above',
} as const;

export function formatMonthlyIncome(range?: string | null, amount?: number | null): string {
  if (range && Object.hasOwn(MONTHLY_INCOME_RANGES, range)) {
    return MONTHLY_INCOME_RANGES[range as keyof typeof MONTHLY_INCOME_RANGES];
  }
  return amount == null ? '—' : `₹${amount.toLocaleString('en-IN')}`;
}
