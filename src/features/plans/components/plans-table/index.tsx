'use client';

import { Suspense, useMemo, useSyncExternalStore } from 'react';
import type { Plan } from '../../api/types';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import { keepPreviousData, useQuery, useSuspenseQuery } from '@tanstack/react-query';
import {
  inBrowserSnapshot,
  ListLoadState,
  noSubscribe,
  onServerSnapshot
} from '@/components/ui/table/list-load-state';
import { planApnOptionsQueryOptions, plansQueryOptions } from '../../api/queries';
import { destinationsQueryOptions } from '@/features/destinations/api/queries';
import { regionsQueryOptions } from '@/features/regions/api/queries';
import { buildColumns } from './columns';
import { useProviderOptions } from '@/features/providers/api/use-provider-options';
import { usePlanListFilters } from './use-plan-list-filters';
import { BatchDiscountDialog } from '../batch-discount-dialog';
import { BulkDeletePlansButton } from '../bulk-delete-plans-button';
import { ApnFilterCounts } from '../apn-filter-counts';
import { locationKeywords, locationLabel } from '../../utils/location-options';

/** Enough to cover the whole catalogue; both lists are small and cached. */
const OPTIONS_LIMIT = 500;

const NO_PLANS: Plan[] = [];

/**
 * Drawn in the browser, so changing page keeps the rows on screen with a bar
 * above them, and drops the request of a page already left (vande-0411 #054).
 */
export function PlansTable() {
  const inBrowser = useSyncExternalStore(noSubscribe, inBrowserSnapshot, onServerSnapshot);
  return inBrowser ? (
    <Suspense fallback={<PlansTableSkeleton />}>
      <PlansTableContent />
    </Suspense>
  ) : (
    <PlansTableSkeleton />
  );
}

function PlansTableContent() {
  const { params, apiFilters, filters } = usePlanListFilters();

  const {
    data: responseData,
    isFetching,
    isPending,
    isError,
    refetch
  } = useQuery({
    ...plansQueryOptions(filters),
    placeholderData: keepPreviousData,
    retry: 1
  });
  const pageCount = Math.ceil((responseData?.totalCount ?? 0) / params.perPage);

  // Filter option lists (#010). Cached and shared with the other screens that
  // already load them.
  const { data: apnValues } = useSuspenseQuery(planApnOptionsQueryOptions());
  const { data: destinationsData } = useSuspenseQuery(
    destinationsQueryOptions({ page: 1, limit: OPTIONS_LIMIT })
  );
  const { data: regionsData } = useSuspenseQuery(
    regionsQueryOptions({ page: 1, limit: OPTIONS_LIMIT })
  );

  // Suppliers created by hand too (vande-0612 #017).
  const providerOptions = useProviderOptions();
  const tableColumns = useMemo(
    () =>
      buildColumns({
        providerOptions,
        apnOptions: apnValues.map((apn) => ({ value: apn, label: apn })),
        locationOptions: [
          { value: 'r:all', label: 'Tất cả khu vực', keywords: ['khu vuc', 'region'] },
          // Vietnamese name first, searchable in either language (#018).
          ...regionsData.data.map((region) => ({
            value: `r:${region.id}`,
            label: `Khu vực: ${locationLabel(region)}`,
            keywords: locationKeywords(region)
          })),
          ...destinationsData.data.map((destination) => ({
            value: `d:${destination.id}`,
            label: locationLabel(destination),
            keywords: locationKeywords(destination)
          }))
        ]
      }),
    [apnValues, destinationsData.data, regionsData.data, providerOptions]
  );

  const { table } = useDataTable({
    data: responseData?.data ?? NO_PLANS,
    columns: tableColumns,
    pageCount,
    shallow: true,
    debounceMs: 500,
    initialState: {
      columnPinning: { right: ['actions'] }
    }
  });

  const selectedIds = useMemo(() => {
    return table.getSelectedRowModel().rows.map((row) => row.original.id);
  }, [table.getSelectedRowModel().rows]);

  if (isPending) return <PlansTableSkeleton />;

  return (
    <DataTable table={table} totalRowCount={responseData?.totalCount}>
      <ListLoadState loading={isFetching} failed={isError} onRetry={() => refetch()} />
      <ApnFilterCounts filters={apiFilters} />
      <DataTableToolbar table={table}>
        <BatchDiscountDialog
          selectedIds={selectedIds}
          onSuccess={() => table.resetRowSelection()}
        />
        <BulkDeletePlansButton
          selectedIds={selectedIds}
          onSuccess={() => table.resetRowSelection()}
        />
      </DataTableToolbar>
    </DataTable>
  );
}

export function PlansTableSkeleton() {
  return (
    <div className='flex flex-1 animate-pulse flex-col gap-4'>
      <div className='bg-muted h-10 w-full rounded' />
      <div className='bg-muted h-96 w-full rounded-lg' />
      <div className='bg-muted h-10 w-full rounded' />
    </div>
  );
}
