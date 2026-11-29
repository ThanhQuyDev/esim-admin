import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

/** "Kết nối API" (partner API, 29/11/2026): backend `/partners/me/api/*`. */

export type ApiMode = 'live' | 'test';

export interface ApiKeyRow {
  id: number;
  name: string;
  mode: ApiMode;
  maskedKey: string;
  ipAllowlist: string[];
  lastUsedAt: string | null;
  lastUsedIp: string | null;
  revokedAt: string | null;
  createdAt: string;
  active: boolean;
}

export interface WebhookRow {
  id: number;
  mode: ApiMode;
  url: string;
  events: string[];
  description: string | null;
  isActive: boolean;
  disabledReason: string | null;
  failureStreak: number;
  createdAt: string;
  updatedAt: string;
  secret?: string;
}

export interface WebhookDelivery {
  id: number;
  eventId: string;
  eventType: string;
  status: 'pending' | 'succeeded' | 'failed';
  attempts: number;
  nextAttemptAt: string | null;
  lastStatusCode: number | null;
  lastError: string | null;
  lastResponseBody: string | null;
  lastAttemptAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export interface ApiLogRow {
  id: number;
  mode: ApiMode;
  method: string;
  path: string;
  statusCode: number;
  errorCode: string | null;
  durationMs: number;
  ip: string | null;
  requestId: string;
  keyName: string | null;
  keyPrefix: string | null;
  createdAt: string;
}

export interface ApiAccessOverview {
  access: { enabled: boolean; enabledAt: string | null; eligible: boolean };
  keys: ApiKeyRow[];
  webhooks: WebhookRow[];
  eventTypes: string[];
  rateLimits: Record<string, number>;
}

const BASE = '/partner-portal/api-access';
const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) })
});

export const getApiAccess = () => apiClient<ApiAccessOverview>(BASE);

export const createApiKey = (body: { name: string; mode: ApiMode; ipAllowlist: string[] }) =>
  apiClient<ApiKeyRow & { key: string }>(`${BASE}/keys`, json('POST', body));

export const updateApiKey = (id: number, body: { name?: string; ipAllowlist?: string[] }) =>
  apiClient<ApiKeyRow>(`${BASE}/keys/${id}`, json('PATCH', body));

export const revokeApiKey = (id: number) =>
  apiClient<ApiKeyRow>(`${BASE}/keys/${id}/revoke`, json('POST'));

export const createWebhook = (body: {
  mode: ApiMode;
  url: string;
  events: string[];
  description?: string;
}) => apiClient<WebhookRow>(`${BASE}/webhooks`, json('POST', body));

export const updateWebhook = (
  id: number,
  body: { url?: string; events?: string[]; description?: string; isActive?: boolean }
) => apiClient<WebhookRow>(`${BASE}/webhooks/${id}`, json('PATCH', body));

export const deleteWebhook = (id: number) =>
  apiClient<{ id: number }>(`${BASE}/webhooks/${id}`, json('DELETE'));

export const revealWebhookSecret = (id: number) =>
  apiClient<{ id: number; secret: string }>(`${BASE}/webhooks/${id}/secret`);

export const rotateWebhookSecret = (id: number) =>
  apiClient<WebhookRow>(`${BASE}/webhooks/${id}/rotate-secret`, json('POST'));

export const testWebhook = (id: number) =>
  apiClient<{
    eventId: string;
    delivered: boolean;
    statusCode: number | null;
    error: string | null;
    durationMs: number;
  }>(`${BASE}/webhooks/${id}/test`, json('POST'));

export const getWebhookDeliveries = (id: number) =>
  apiClient<{ data: WebhookDelivery[] }>(`${BASE}/webhooks/${id}/deliveries`);

export const redeliverWebhook = (id: number, deliveryId: number) =>
  apiClient<{ delivered: boolean; statusCode: number | null; error: string | null }>(
    `${BASE}/webhooks/${id}/deliveries/${deliveryId}/redeliver`,
    json('POST')
  );

export const getApiLogs = (onlyErrors: boolean) =>
  apiClient<ApiLogRow[]>(`${BASE}/logs?limit=200${onlyErrors ? '&onlyErrors=true' : ''}`);

export const apiAccessKeys = {
  all: ['partner-portal', 'api-access'] as const,
  overview: () => [...apiAccessKeys.all, 'overview'] as const,
  deliveries: (id: number) => [...apiAccessKeys.all, 'deliveries', id] as const,
  logs: (onlyErrors: boolean) => [...apiAccessKeys.all, 'logs', onlyErrors] as const
};

export const apiAccessQueryOptions = () =>
  queryOptions({ queryKey: apiAccessKeys.overview(), queryFn: getApiAccess });

export const apiLogsQueryOptions = (onlyErrors: boolean) =>
  queryOptions({ queryKey: apiAccessKeys.logs(onlyErrors), queryFn: () => getApiLogs(onlyErrors) });

export const webhookDeliveriesQueryOptions = (id: number) =>
  queryOptions({
    queryKey: apiAccessKeys.deliveries(id),
    queryFn: () => getWebhookDeliveries(id)
  });

/** What each event means, for the checkboxes and the docs. */
export const EVENT_LABELS: Record<string, string> = {
  'order.created': 'Đơn mới được tạo và đã trừ ví',
  'order.completed': 'Đơn đã cấp đủ eSIM / topup xong',
  'order.failed': 'Đơn lỗi, cần esim.vn xử lý',
  'order.cancelled': 'Đơn bị huỷ',
  'order.refunded': 'Có tiền hoàn về ví cho đơn',
  'esim.ready': 'eSIM đã có QR, gửi được cho khách',
  'esim.activated': 'Khách đã kích hoạt eSIM',
  'topup.completed': 'Topup đã nạp vào eSIM',
  'topup.failed': 'Topup không nạp được'
};
