import PageContainer from '@/components/layout/page-container';
import { PortalApiView } from '@/features/partner-portal/components/portal-api-view';
import { PortalFeatureGate } from '@/features/partner-portal/components/portal-feature-gate';

export const metadata = {
  title: 'Cổng đối tác: Kết nối API'
};

export default function PortalApiPage() {
  return (
    <PageContainer
      scrollable
      pageTitle='Kết nối API'
      pageDescription='Cho website hoặc phần mềm của bạn tự đặt eSIM, lấy QR, topup và nhận thông báo từ esim.vn.'
    >
      <PortalFeatureGate
        allow={['distribution']}
        title='Kết nối API không áp dụng cho đối tác tiếp thị'
        description='API dành cho đối tác phân phối mua eSIM bằng ví ký quỹ để bán lại trên website của mình.'
      >
        <PortalApiView />
      </PortalFeatureGate>
    </PageContainer>
  );
}
