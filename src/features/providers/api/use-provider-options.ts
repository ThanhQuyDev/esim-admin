'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { OVERVIEW_PROVIDERS, PROVIDER_LABELS } from '@/features/overview/api/constants';
import { providerSalesStatusesQueryOptions } from './queries';

/**
 * Every supplier the CMS knows: the built-in ones first, then any other in
 * "Danh sách Nhà cung cấp" — one created by hand shows in the overview and in
 * the supplier filters of "Gói eSIM" and "Quản lý eSIM" as soon as it is made
 * (vande-0612 #017). The built-in list while the registry loads.
 */
export function useProviderSlugs(): string[] {
  const { data } = useQuery({ ...providerSalesStatusesQueryOptions(), retry: false });
  return useMemo(() => {
    const known = OVERVIEW_PROVIDERS as readonly string[];
    const extra = (data?.data ?? [])
      .map((row) => row.provider)
      // Domestic stock imported before vande #001 carried the bare carrier.
      .filter((slug) => !known.includes(slug) && slug !== 'itel')
      .sort();
    return [...known, ...extra];
  }, [data]);
}

/** The same list as filter options, by the name set in the registry. */
export function useProviderOptions(): { value: string; label: string }[] {
  const slugs = useProviderSlugs();
  const { data } = useQuery({ ...providerSalesStatusesQueryOptions(), retry: false });
  return useMemo(() => {
    const names = new Map((data?.data ?? []).map((row) => [row.provider, row.displayName]));
    return slugs.map((value) => ({
      value,
      label: names.get(value) || PROVIDER_LABELS[value] || value
    }));
  }, [slugs, data]);
}
