'use client';

/**
 * "Kết nối API" (partner API, 29/11/2026): whether this partner's website may
 * buy through the API. Off by default; switching it off stops every key at
 * once, switching it back on brings the same keys back.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Switch } from '@/components/ui/switch';
import { apiClient } from '@/lib/api-client';

type ApiAccess = {
  enabled: boolean;
  enabledAt: string | null;
  eligible: boolean;
  keys: { id: number; name: string; mode: 'live' | 'test'; maskedKey: string; active: boolean }[];
};

export function PartnerApiAccessCard({ partnerId }: { partnerId: number }) {
  const qc = useQueryClient();
  const key = ['partners', partnerId, 'api-access'];
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => apiClient<ApiAccess>(`/partners/${partnerId}/api-access`)
  });
  const save = useMutation({
    mutationFn: (enabled: boolean) =>
      apiClient(`/partners/${partnerId}/api-access`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled })
      }),
    onSuccess: (_r, enabled) => {
      toast.success(enabled ? 'Đã bật kết nối API' : 'Đã tắt kết nối API');
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Không lưu được')
  });
  if (!data?.eligible) return null;
  const active = data.keys.filter((k) => k.active);
  return (
    <div className='mt-4 flex items-start justify-between gap-4 border-t pt-4'>
      <div>
        <p className='text-sm font-medium'>Kết nối API</p>
        <p className='text-muted-foreground text-xs'>
          Cho phép đối tác tạo API key trong cổng đối tác để website của họ tự đặt eSIM bằng ví ký
          quỹ, lấy QR, topup và nhận webhook. Tắt đi thì mọi key ngừng hoạt động ngay (không bị xoá,
          bật lại là dùng tiếp).
        </p>
        <p className='text-muted-foreground mt-1 text-xs'>
          {active.length
            ? `Key đang dùng: ${active.map((k) => `${k.name} (${k.mode === 'live' ? 'thật' : 'thử'})`).join(', ')}`
            : 'Chưa có key nào đang dùng.'}
        </p>
      </div>
      <Switch
        checked={data.enabled}
        disabled={save.isPending}
        onCheckedChange={(checked) => save.mutate(checked)}
        aria-label='Kết nối API'
      />
    </div>
  );
}
