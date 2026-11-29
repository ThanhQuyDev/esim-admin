import { NextRequest } from 'next/server';
import { proxyPartnerPortal } from '../../_proxy';

/**
 * "Kết nối API" (partner API, 29/11/2026): keys, webhooks and the call log,
 * all under the backend's `/partners/me/api/*`.
 */
type Ctx = { params: Promise<{ path?: string[] }> };

async function target(ctx: Ctx) {
  const { path } = await ctx.params;
  const rest = (path ?? []).map(encodeURIComponent).join('/');
  return rest ? `/me/api/${rest}` : '/me/api';
}

export async function GET(request: NextRequest, ctx: Ctx) {
  return proxyPartnerPortal(request, await target(ctx));
}

export async function POST(request: NextRequest, ctx: Ctx) {
  const body = await request.text();
  return proxyPartnerPortal(request, await target(ctx), {
    method: 'POST',
    body: body || undefined
  });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const body = await request.text();
  return proxyPartnerPortal(request, await target(ctx), { method: 'PATCH', body });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  return proxyPartnerPortal(request, await target(ctx), { method: 'DELETE' });
}
