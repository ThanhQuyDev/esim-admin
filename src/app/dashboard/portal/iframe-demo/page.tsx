import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { PortalIframeDemoView } from '@/features/partner-portal/components/portal-iframe-demo-view';
import { PortalFeatureGate } from '@/features/partner-portal/components/portal-feature-gate';

export const metadata = {
  title: 'Cổng đối tác: Demo iframe'
};

export default function PortalIframeDemoPage() {
  return (
    <PageContainer
      pageTitle='Demo iframe'
      pageDescription='Xem iframe bán hàng của bạn hiện ra thế nào trên trang web, trên máy tính và điện thoại.'
    >
      <PortalFeatureGate
        allow={['kol']}
        allowIfAffiliate
        title='Iframe bán hàng chưa được bật'
        description='Chương trình tiếp thị chưa được bật cho tài khoản của bạn. Liên hệ esim.vn nếu bạn muốn nhúng iframe bán hàng.'
      >
        <Suspense>
          <PortalIframeDemoView />
        </Suspense>
      </PortalFeatureGate>
    </PageContainer>
  );
}
