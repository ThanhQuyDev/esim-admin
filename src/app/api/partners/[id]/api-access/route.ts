import { NextRequest } from 'next/server';
import { proxyAdminPartners } from '../../_proxy';

/** "Kết nối API" switch and the partner's keys (partner API, 29/11/2026). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyAdminPartners(request, `/${id}/api-access`);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.text();
  return proxyAdminPartners(request, `/${id}/api-access`, { method: 'PATCH', body });
}
