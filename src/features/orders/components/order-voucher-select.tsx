'use client';

import { useQuery } from '@tanstack/react-query';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { couponsQueryOptions } from '@/features/coupons/api/queries';
import type { Coupon } from '@/features/coupons/api/types';

const NONE = 'none';

/** "Giảm 10%, tối đa 50.000₫" / "Giảm 30.000₫". */
export function voucherOffer(
  c: Pick<
    Coupon,
    'discountType' | 'discountPercent' | 'discountAmount' | 'maxDiscountAmount' | 'minOrderAmount'
  >
): string {
  const vnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')}₫`;
  const off =
    c.discountType === 'fixed'
      ? `Giảm ${vnd(Number(c.discountAmount))}`
      : `Giảm ${c.discountPercent}%${c.maxDiscountAmount ? `, tối đa ${vnd(Number(c.maxDiscountAmount))}` : ''}`;
  return Number(c.minOrderAmount) > 0 ? `${off} · đơn từ ${vnd(Number(c.minOrderAmount))}` : off;
}

/** A code an admin can still give: on, not expired, uses left (vande-0612 #004). */
export function usableVoucher(c: Coupon, now = new Date()): boolean {
  if (!c.isActive) return false;
  if (c.expiresAt && new Date(c.expiresAt) <= now) return false;
  if (c.maxUsage != null && Number(c.usageCount ?? 0) >= Number(c.maxUsage)) return false;
  return true;
}

/**
 * "Voucher" for orders an admin places for customers (vande-0612 #004): the
 * customer gets the price they saw on the website, and the order's revenue is
 * what was really charged. The server checks the code again (expiry, uses,
 * minimum order, per-customer limit), exactly as at checkout.
 */
export function OrderVoucherSelect({
  id,
  value,
  onChange,
  hint
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  /** e.g. "Áp dụng cho từng đơn của file" for a bulk upload. */
  hint?: string;
}) {
  const { data, isLoading } = useQuery(
    couponsQueryOptions({ page: 1, limit: 100, filters: JSON.stringify({ isActive: true }) })
  );
  const usable = (data?.data ?? []).filter((c) => usableVoucher(c));
  return (
    <div className='space-y-2'>
      <Label htmlFor={id}>Voucher</Label>
      <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? '' : v)}>
        <SelectTrigger id={id} className='w-full' data-testid='order-voucher'>
          <SelectValue placeholder={isLoading ? 'Đang tải voucher…' : 'Không dùng voucher'} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>Không dùng voucher</SelectItem>
          {usable.map((c) => (
            <SelectItem key={c.id} value={c.code}>
              <span className='font-mono'>{c.code}</span>
              <span className='text-muted-foreground'> — {voucherOffer(c)}</span>
              {c.partnerName ? (
                <span className='text-muted-foreground'> · {c.partnerName}</span>
              ) : null}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className='text-muted-foreground text-xs'>
        {hint ??
          'Giá đơn được giảm như khi khách tự áp mã trên web; hệ thống kiểm tra lại hạn, lượt dùng và giá trị đơn tối thiểu.'}
      </p>
    </div>
  );
}
