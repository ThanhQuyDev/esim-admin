import { z } from 'zod';

/**
 * Read a hand-typed VND amount. VND has no decimals, so every separator an
 * admin may type is dropped — "78,330,000", "78.330.000" and "78 330 000" all
 * read as 78330000 — and a leading "-" keeps an adjustment negative.
 * Returns null when there are no digits at all.
 */
export function parseVndAmount(value: string | number): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value) : null;
  }
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;
  const amount = Number(digits);
  return trimmed.startsWith('-') ? -amount : amount;
}

/**
 * Read a hand-typed dollar amount (vande-0612 #023): "2,000.50", "2000.5" and
 * "2 000" are all fine; a comma is a thousands separator, the dot the decimal
 * point. Returns null when there is no number in it.
 */
export function parseUsdAmount(value: string): number | null {
  const trimmed = value.trim();
  const cleaned = trimmed.replace(/[\s,$]/g, '');
  if (!/^-?\d*(\.\d+)?$/.test(cleaned) || !/\d/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100) / 100;
}

/** An amount in the currency picked. */
export function parseAmount(value: string, currency: 'VND' | 'USD'): number | null {
  return currency === 'USD' ? parseUsdAmount(value) : parseVndAmount(value);
}

export const providerDepositEntrySchema = z
  .object({
    provider: z.string().min(1, 'Chọn nhà cung cấp'),
    type: z.enum(['deposit', 'adjustment', 'reconciliation']),
    currency: z.enum(['VND', 'USD']),
    // VND for one dollar; empty = the current rate.
    exchangeRate: z.string(),
    // Plain text, not number inputs: a number input stored a number in a
    // string field, so saving always failed validation (#006).
    amountVnd: z.string(),
    reportedBalanceVnd: z.string(),
    occurredAt: z.string(),
    note: z.string()
  })
  .superRefine((value, ctx) => {
    const reported = value.reportedBalanceVnd.trim();

    const usd = value.currency === 'USD';
    if (value.type !== 'reconciliation') {
      const amount = parseAmount(value.amountVnd, value.currency);
      if (amount === null || amount === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['amountVnd'],
          message: usd ? 'Nhập số tiền, VD: 2,000.50' : 'Nhập số tiền, VD: 78,330,000'
        });
      }
    } else if (reported === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['reportedBalanceVnd'],
        message: 'Nhập số dư nhà cung cấp đang báo'
      });
    }

    if (reported !== '' && parseAmount(reported, value.currency) === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['reportedBalanceVnd'],
        message: usd ? 'Số dư không hợp lệ, VD: 1,650.50' : 'Số dư không hợp lệ, VD: 42,000,000'
      });
    }

    const rate = value.exchangeRate.trim();
    if (usd && rate !== '' && !((parseVndAmount(rate) ?? 0) > 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['exchangeRate'],
        message: 'Tỷ giá không hợp lệ, VD: 26,300'
      });
    }
  });

export type ProviderDepositEntryFormValues = z.infer<typeof providerDepositEntrySchema>;
