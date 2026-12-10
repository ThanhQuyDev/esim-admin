'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Icons } from '@/components/icons';
import { formatTimeDateVn, formatVnd } from '@/lib/format';
import { PROVIDER_LABELS } from '@/features/overview/api/constants';
import { providerDepositEntriesQueryOptions } from '../api/queries';
import { deleteProviderDepositEntryMutation } from '../api/mutations';
import { ENTRY_TYPE_OPTIONS } from '../api/types';
import type { ProviderDepositEntry } from '../api/types';
import { formatUsd } from './money';

const TYPE_LABELS = Object.fromEntries(ENTRY_TYPE_OPTIONS.map((o) => [o.value, o.label]));

/**
 * A figure as it was typed (vande-0612 #023): dollars for a USD entry, with
 * the VND it counts as underneath.
 */
function Money({
  entry,
  typed,
  vnd
}: {
  entry: ProviderDepositEntry;
  typed: number | string | null | undefined;
  vnd: number | string | null;
}) {
  if (vnd === null) return <>—</>;
  if (entry.currency !== 'USD') return <>{formatVnd(Number(vnd))}</>;
  return (
    <span className='inline-flex flex-col items-end'>
      <span>{formatUsd(Number(typed ?? 0))}</span>
      <span className='text-muted-foreground text-xs'>
        ≈ {formatVnd(Number(vnd))}
        {entry.exchangeRate ? ` · ${Number(entry.exchangeRate).toLocaleString('vi-VN')}₫/$` : ''}
      </span>
    </span>
  );
}

interface ProviderDepositEntriesDialogProps {
  provider: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Every hand-entered movement for one supplier, newest first. */
export function ProviderDepositEntriesDialog({
  provider,
  open,
  onOpenChange
}: ProviderDepositEntriesDialogProps) {
  const { data, isLoading } = useQuery(
    providerDepositEntriesQueryOptions({ provider, limit: 100 })
  );

  const remove = useMutation({
    ...deleteProviderDepositEntryMutation,
    onSuccess: () => toast.success('Đã xoá bản ghi.'),
    onError: (e) => toast.error(e.message || 'Không xoá được')
  });

  const entries = data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-5xl'>
        <DialogHeader>
          <DialogTitle>Lịch sử ký quỹ — {PROVIDER_LABELS[provider] ?? provider}</DialogTitle>
          <DialogDescription>
            Chỉ gồm các bản ghi nhập tay. Tiền đã dùng lấy tự động từ đơn hàng nên không nằm trong
            danh sách này.
          </DialogDescription>
        </DialogHeader>

        <div className='max-h-[60vh] overflow-auto'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thời điểm</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead className='text-right'>Số tiền</TableHead>
                <TableHead className='text-right'>Nhà cung cấp báo</TableHead>
                <TableHead>Ghi chú</TableHead>
                <TableHead className='w-10' />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className='py-8 text-center'>
                    Đang tải…
                  </TableCell>
                </TableRow>
              ) : entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className='text-muted-foreground py-8 text-center'>
                    Chưa có bản ghi nào.
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className='whitespace-nowrap'>
                      {formatTimeDateVn(entry.occurredAt)}
                    </TableCell>
                    <TableCell>
                      <Badge variant='secondary'>{TYPE_LABELS[entry.type] ?? entry.type}</Badge>
                    </TableCell>
                    <TableCell className='text-right font-mono whitespace-nowrap'>
                      {entry.type === 'reconciliation' ? (
                        '—'
                      ) : (
                        <Money entry={entry} typed={entry.amount} vnd={entry.amountVnd} />
                      )}
                    </TableCell>
                    <TableCell className='text-right font-mono whitespace-nowrap'>
                      <Money
                        entry={entry}
                        typed={entry.reportedBalance}
                        vnd={entry.reportedBalanceVnd}
                      />
                    </TableCell>
                    {/* The whole note, wrapped: it was cut after two lines (vande-0612 #023). */}
                    <TableCell className='text-muted-foreground min-w-[14rem] text-sm whitespace-pre-wrap break-words'>
                      {entry.note ?? '—'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant='ghost'
                        size='icon'
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(entry.id)}
                        aria-label='Xoá bản ghi'
                      >
                        <Icons.trash className='h-4 w-4' />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
