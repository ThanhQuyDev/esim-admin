'use client';

import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { providerDepositSummaryQueryOptions } from '../api/queries';
import { ProviderDepositFormDialog } from './provider-deposit-form-dialog';
import { ProviderDepositEntriesDialog } from './provider-deposit-entries-dialog';
import type { ProviderDepositCurrency, ProviderDepositSummary } from '../api/types';
import { formatUsd } from './money';

type Figure = 'deposited' | 'spent' | 'expected' | 'reported' | 'difference';

const VND_OF: Record<Figure, keyof ProviderDepositSummary> = {
  deposited: 'totalDepositedVnd',
  spent: 'totalSpentVnd',
  expected: 'expectedBalanceVnd',
  reported: 'reportedBalanceVnd',
  difference: 'differenceVnd'
};

/**
 * A figure of a row in the unit the table is shown in (vande-0612 #023). The
 * dollar view uses the server's dollar figures: what was paid in dollars reads
 * exactly as typed; only VND amounts and the spend go through today's rate.
 */
function moneyIn(view: ProviderDepositCurrency) {
  return (row: ProviderDepositSummary, figure: Figure): string => {
    if (view === 'USD' && row.usd) {
      const value = row.usd[figure];
      return value === null ? '—' : formatUsd(value);
    }
    const vnd = row[VND_OF[figure]] as number | null;
    return vnd === null ? '—' : formatVnd(vnd);
  };
}

/**
 * How far the supplier's own figure is from ours. Anything non-zero is worth
 * chasing, so it is coloured rather than left as one more number in a row.
 */
function DriftCell({
  row,
  money
}: {
  row: ProviderDepositSummary;
  money: (row: ProviderDepositSummary, figure: Figure) => string;
}) {
  if (row.differenceVnd === null) {
    return <span className='text-muted-foreground text-sm'>Chưa đối soát</span>;
  }

  if (row.differenceVnd === 0) {
    return (
      <Badge variant='default' className='gap-1'>
        <Icons.check className='h-3 w-3' />
        Khớp
      </Badge>
    );
  }

  return (
    <Badge variant='destructive' className='font-mono'>
      {row.differenceVnd > 0 ? '+' : ''}
      {money(row, 'difference')}
    </Badge>
  );
}

export function ProviderDepositsTable() {
  const { data } = useSuspenseQuery(providerDepositSummaryQueryOptions());
  const [entryProvider, setEntryProvider] = useState<string | null>(null);
  const [historyProvider, setHistoryProvider] = useState<string | null>(null);
  const [view, setView] = useState<ProviderDepositCurrency>('VND');

  const rows = data.data;
  const rate = data.usdToVndRate ?? null;
  const money = moneyIn(view);
  const currencyOf = (provider: string) =>
    rows.find((r) => r.provider === provider)?.currency ?? 'VND';

  return (
    <>
      <Card>
        <CardHeader>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <CardTitle>Ký quỹ theo nhà cung cấp</CardTitle>
            {/* VNĐ or USD (vande-0612 #023). */}
            <div className='flex items-center gap-2 text-sm'>
              <span className='text-muted-foreground'>Hiện số theo</span>
              <div className='inline-flex rounded-md border p-0.5' role='group'>
                {(['VND', 'USD'] as const).map((unit) => (
                  <Button
                    key={unit}
                    type='button'
                    size='sm'
                    variant={view === unit ? 'default' : 'ghost'}
                    className='h-7 px-3'
                    disabled={unit === 'USD' && !rows.some((r) => r.usd)}
                    onClick={() => setView(unit)}
                    data-testid={`deposit-view-${unit}`}
                  >
                    {unit === 'VND' ? 'VNĐ' : 'USD'}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <CardDescription>
            &quot;Đã dùng&quot; được cộng tự động từ giá vốn của các đơn đã hoàn tất, nên số dư dự
            kiến luôn khớp với trang Tổng quan. Cột chênh lệch so số dư đối tác báo với số dư dự
            kiến.
            {view === 'USD' && rate
              ? ` Khoản nạp bằng USD hiện đúng số đã nhập; khoản nạp bằng VNĐ và tiền đã dùng quy ra USD theo tỷ giá hôm nay ${Math.round(rate).toLocaleString('vi-VN')}₫/$.`
              : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nhà cung cấp</TableHead>
                  <TableHead className='text-right'>Đã ký quỹ</TableHead>
                  <TableHead className='text-right'>Đã dùng</TableHead>
                  <TableHead className='text-right'>Số dư dự kiến</TableHead>
                  <TableHead className='text-right'>Nhà cung cấp báo</TableHead>
                  <TableHead>Chênh lệch</TableHead>
                  <TableHead>Đối soát lúc</TableHead>
                  <TableHead className='text-right'>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className='text-muted-foreground py-10 text-center'>
                      Chưa có dữ liệu. Bấm &quot;Ghi nhận ký quỹ&quot; để nhập số tiền đã chuyển cho
                      nhà cung cấp.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.provider}>
                      <TableCell className='font-medium'>
                        {PROVIDER_LABELS[row.provider] ?? row.provider}
                      </TableCell>
                      <TableCell className='text-right font-mono'>
                        {money(row, 'deposited')}
                      </TableCell>
                      <TableCell className='text-right font-mono'>{money(row, 'spent')}</TableCell>
                      <TableCell
                        className={`text-right font-mono font-medium ${
                          row.expectedBalanceVnd < 0 ? 'text-destructive' : ''
                        }`}
                      >
                        {money(row, 'expected')}
                      </TableCell>
                      <TableCell className='text-right font-mono'>
                        {money(row, 'reported')}
                      </TableCell>
                      <TableCell>
                        <DriftCell row={row} money={money} />
                      </TableCell>
                      <TableCell className='text-muted-foreground text-sm'>
                        {formatTimeDateVn(row.reportedAt) || '—'}
                      </TableCell>
                      <TableCell className='text-right whitespace-nowrap'>
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() => setHistoryProvider(row.provider)}
                        >
                          Lịch sử ({row.entryCount})
                        </Button>
                        <Button
                          variant='outline'
                          size='sm'
                          className='ml-2'
                          onClick={() => setEntryProvider(row.provider)}
                        >
                          Ghi nhận
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {entryProvider && (
        <ProviderDepositFormDialog
          key={entryProvider}
          provider={entryProvider}
          currency={currencyOf(entryProvider)}
          usdToVndRate={rate}
          open
          onOpenChange={(open) => !open && setEntryProvider(null)}
        />
      )}

      {historyProvider && (
        <ProviderDepositEntriesDialog
          key={historyProvider}
          provider={historyProvider}
          open
          onOpenChange={(open) => !open && setHistoryProvider(null)}
        />
      )}
    </>
  );
}

export function ProviderDepositsTableSkeleton() {
  return (
    <div className='flex flex-1 animate-pulse flex-col gap-4'>
      <div className='bg-muted h-10 w-full rounded' />
      <div className='bg-muted h-96 w-full rounded-lg' />
    </div>
  );
}
