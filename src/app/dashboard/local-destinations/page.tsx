import PageContainer from '@/components/layout/page-container';
import DestinationListingPage from '@/features/destinations/components/destination-listing';
import { searchParamsCache } from '@/lib/searchparams';
import type { SearchParams } from 'nuqs/server';
import { DestinationFormDialogTrigger } from '@/features/destinations/components/destination-form-dialog';

export const metadata = {
  title: 'Dashboard: eSIM nội địa'
};

type PageProps = {
  searchParams: Promise<SearchParams>;
};

/**
 * The domestic carriers' own pages (Vietnamobile, iTEL…), kept apart from the
 * countries in "Điểm đến" (vande-0612 #020). Same records and the same form,
 * opened as Local.
 */
export default async function LocalDestinationsPage(props: PageProps) {
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      scrollable={false}
      pageTitle='eSIM nội địa'
      pageDescription='Trang sản phẩm của từng nhà mạng nội địa: ảnh, logo, tiêu đề, mô tả, slug và nhà cung cấp gắn với nó.'
      pageHeaderAction={<DestinationFormDialogTrigger esimType='local' />}
    >
      <DestinationListingPage esimType='local' />
    </PageContainer>
  );
}
