import PageContainer from '@/components/layout/page-container';
import { PortalHoldNotice } from '@/features/partner-portal/components/portal-hold-notice';
import { PortalIframeView } from '@/features/partner-portal/components/portal-iframe-view';
import { PortalFeatureGate } from '@/features/partner-portal/components/portal-feature-gate';

export const metadata = {
  title: 'Cổng đối tác: Iframe bán hàng'
};

export default function PortalIframePage() {
  return (
    <PageContainer
      pageTitle='Iframe bán hàng'
      pageDescription='Nhúng cửa hàng eSIM vào trang web của bạn và nhận hoa hồng cho mỗi đơn.'
    >
      <PortalFeatureGate
        allow={['kol']}
        allowIfAffiliate
        title='Iframe bán hàng chưa được bật'
        description='Chương trình tiếp thị chưa được bật cho tài khoản của bạn. Liên hệ esim.vn nếu bạn muốn nhúng iframe bán hàng.'
      >
        <div className='space-y-4'>
          <PortalHoldNotice />
          <PortalIframeView />
        </div>
      </PortalFeatureGate>
    </PageContainer>
  );
}
