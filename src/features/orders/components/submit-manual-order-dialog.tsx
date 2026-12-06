'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FormDialog } from '@/components/ui/form-dialog';
import { Icons } from '@/components/icons';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { submitManualOrderMutation } from '../api/mutations';
import { submitManualOrderSchema, type SubmitManualOrderFormValues } from '../schemas/admin';
import type { SubmitManualOrderPayload } from '../api/types';
import {
  ManualOrderLines,
  emptyManualOrderLine,
  manualLineDays,
  type ManualOrderLine
} from './manual-order-lines';
import { ManualOrderFileImport } from './manual-order-file-import';
import { OrderVoucherSelect } from './order-voucher-select';
import {
  PACING_EMAIL_DEFAULT,
  PacingRangeField,
  pacingPayload,
  provisionEtaText,
  type PacingText
} from './pacing-range-field';

interface SubmitManualOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SubmitManualOrderDialog({ open, onOpenChange }: SubmitManualOrderDialogProps) {
  const router = useRouter();
  const [lines, setLines] = useState<ManualOrderLine[]>(() => [emptyManualOrderLine()]);
  const [triedSubmit, setTriedSubmit] = useState(false);
  // From the second kind of eSIM on, each eSIM is asked for on its own
  // (vande-1411 #003).
  const [pacing, setPacing] = useState<PacingText>({ min: '', max: '' });
  const [couponCode, setCouponCode] = useState('');
  const paced = lines.length >= 2;
  const esimCount = lines.reduce((sum, line) => sum + Math.max(0, Number(line.quantity) || 0), 0);

  const mutation = useMutation({
    ...submitManualOrderMutation,
    onSuccess: (order) => {
      toast.success(`Đã đặt đơn hộ thành công: ${order.orderNumber}`, {
        description:
          provisionEtaText(order.provisionEta) ??
          'Hãy mở chi tiết đơn để xác nhận eSIM đã được provision.',
        action: {
          label: 'Mở chi tiết',
          onClick: () => router.push(`/dashboard/orders/${order.id}`)
        }
      });
      onOpenChange(false);
    },
    onError: (e) => {
      toast.error(e.message || 'Đặt đơn hộ thất bại');
    }
  });

  const form = useAppForm({
    defaultValues: {
      email: '',
      customerName: '',
      packageCode: '',
      slug: '',
      quantity: '1'
    } as SubmitManualOrderFormValues,
    validators: { onSubmit: submitManualOrderSchema },
    onSubmit: async ({ value }) => {
      setTriedSubmit(true);
      const ready = lines.every(
        (line) =>
          line.plan &&
          Number(line.quantity) >= 1 &&
          (!line.plan.isAbleMultidate || (Number(line.days) >= 1 && Number(line.days) <= 365))
      );
      if (!ready) return;
      const customerName = value.customerName.trim();
      const payload: SubmitManualOrderPayload = {
        email: value.email.trim(),
        // Omitted when blank, so the backend leaves a new account nameless
        // rather than storing an empty string (#041).
        ...(customerName && { customerName }),
        items: lines.map((line) => ({
          packageCode: line.plan!.packageCode,
          slug: line.plan!.slug,
          quantity: Number(line.quantity),
          ...(manualLineDays(line) ? { periodNum: manualLineDays(line) } : {})
        })),
        ...(lines.length >= 2 ? pacingPayload(pacing) : {}),
        ...(couponCode ? { couponCode } : {})
      };
      await mutation.mutateAsync(payload);
    }
  });

  useEffect(() => {
    if (!open) {
      form.reset();
      setLines([emptyManualOrderLine()]);
      setTriedSubmit(false);
      setPacing({ min: '', max: '' });
      setCouponCode('');
    }
  }, [open, form]);

  const { FormTextField } = useFormFields<SubmitManualOrderFormValues>();

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Đặt đơn hộ khách'
      description='Tạo đơn hàng đã thanh toán cho người dùng có sẵn. Bypass cổng thanh toán.'
      formId='submit-manual-order-form'
      isLoading={mutation.isPending}
      submitLabel='Tạo đơn'
      metaInfo={
        <>
          <Icons.order className='h-4 w-4' />
          <span>Đơn hàng thủ công</span>
        </>
      }
    >
      <form.AppForm>
        <form.Form id='submit-manual-order-form' className='space-y-6'>
          <Alert>
            <Icons.warning className='h-4 w-4' />
            <AlertTitle>Lưu ý quan trọng</AlertTitle>
            <AlertDescription>
              <ul className='list-disc space-y-1 pl-4 text-xs'>
                <li>
                  Email <strong>chưa có tài khoản</strong> vẫn đặt được — hệ thống tự tạo tài khoản
                  khách (chưa đặt mật khẩu, khách tự dùng &quot;Quên mật khẩu&quot; nếu muốn đăng
                  nhập).
                </li>
                <li>
                  Đơn được đặt trực tiếp với trạng thái <strong>paid</strong>, không qua cổng thanh
                  toán.
                </li>
                <li>
                  Hệ thống <strong>KHÔNG gửi email tự động</strong>. Sau khi xác nhận tiền về, dùng
                  nút &quot;Gửi lại email eSIM&quot; trên trang chi tiết đơn.
                </li>
              </ul>
            </AlertDescription>
          </Alert>
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <FormTextField
              name='email'
              label='Email khách hàng'
              required
              type='email'
              placeholder='khachquen@example.com'
            />
            <FormTextField
              name='customerName'
              label='Tên khách hàng'
              placeholder='Nguyễn Văn A'
              description='Chỉ dùng khi email chưa có tài khoản'
            />
          </div>
          <ManualOrderFileImport lines={lines} onChange={setLines} />
          {/* One row per kind of eSIM, each with its filters and quantity (#031). */}
          <ManualOrderLines lines={lines} onChange={setLines} showErrors={triedSubmit} />
          <OrderVoucherSelect id='manual-voucher' value={couponCode} onChange={setCouponCode} />
          {paced && (
            <PacingRangeField
              id='manual-pacing'
              label='Khoảng giây giữa các lần gọi API lấy eSIM'
              value={pacing}
              onChange={setPacing}
              fallback={PACING_EMAIL_DEFAULT}
              esimCount={esimCount}
              emails={false}
            />
          )}
        </form.Form>
      </form.AppForm>
    </FormDialog>
  );
}
