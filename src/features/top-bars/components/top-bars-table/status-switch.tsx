'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { updateTopBarMutation } from '../../api/mutations';
import type { TopBar } from '../../api/types';

/**
 * Switch a top bar on or off right from the list (vande-0612 #024): turning
 * one off used to mean deleting it and typing it again later.
 */
export function TopBarStatusSwitch({ data }: { data: TopBar }) {
  const active = data.isActive ?? true;
  const mutation = useMutation({
    ...updateTopBarMutation,
    onSuccess: (_, { values }) =>
      toast.success(values.isActive ? 'Đã bật Top Bar' : 'Đã tắt Top Bar'),
    onError: (e) => toast.error(e.message || 'Không đổi được trạng thái')
  });

  return (
    <div className='flex items-center gap-2'>
      <Switch
        checked={mutation.isPending ? !active : active}
        disabled={mutation.isPending}
        onCheckedChange={(next) => mutation.mutate({ id: data.id, values: { isActive: next } })}
        aria-label={active ? 'Tắt Top Bar' : 'Bật Top Bar'}
        data-testid={`top-bar-active-${data.id}`}
      />
      <span className={active ? 'text-sm' : 'text-muted-foreground text-sm'}>
        {active ? 'Hoạt động' : 'Không hoạt động'}
      </span>
    </div>
  );
}
