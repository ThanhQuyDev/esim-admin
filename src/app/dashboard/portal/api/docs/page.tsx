import PageContainer from '@/components/layout/page-container';
import { PortalApiDocsView } from '@/features/partner-portal/components/portal-api-docs-view';

export const metadata = {
  title: 'Cổng đối tác: Tài liệu API'
};

export default function PortalApiDocsPage() {
  return (
    <PageContainer
      scrollable
      pageTitle='Tài liệu API'
      pageDescription='Hướng dẫn tích hợp API esim.vn vào website của bạn.'
    >
      <PortalApiDocsView />
    </PageContainer>
  );
}
