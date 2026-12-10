'use client';

import { useQuery } from '@tanstack/react-query';
import { getFaqs } from '../api/service';

/** Questions already on the system, to warn about a near-copy (vande #084). */
export function useSimilarFaqs(enabled: boolean) {
  return useQuery({
    queryKey: ['faqs', 'all-for-similar'],
    queryFn: async () => {
      const all = [];
      for (let page = 1; page <= 20; page++) {
        const res = await getFaqs({ page, limit: 100 });
        all.push(...res.data);
        if (!res.hasNextPage) break;
      }
      return all.map((f) => ({
        id: f.id,
        title: f.question,
        body: f.answer,
        language: f.language,
        isActive: f.isActive
      }));
    },
    enabled,
    staleTime: 60_000
  });
}
