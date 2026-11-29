'use client';

/**
 * "Kết nối API" (partner API, 29/11/2026): the partner's own website buys
 * through esim.vn with an API key. This page makes and revokes keys, sets up
 * webhooks and shows the last calls; the reference itself is "Tài liệu API".
 */

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Icons } from '@/components/icons';

import {
  EVENT_LABELS,
  apiAccessKeys,
  apiAccessQueryOptions,
  apiLogsQueryOptions,
  createApiKey,
  createWebhook,
  deleteWebhook,
  redeliverWebhook,
  revealWebhookSecret,
  revokeApiKey,
  rotateWebhookSecret,
  testWebhook,
  updateApiKey,
  updateWebhook,
  webhookDeliveriesQueryOptions,
  type ApiKeyRow,
  type ApiMode,
  type WebhookRow
} from '../api/api-access';

export const PARTNER_API_BASE_URL = 'https://api.esim.vn/api/v1/partner-api';

function fmt(date: string | null | undefined) {
  if (!date) return '—';
  return new Date(date).toLocaleString('vi-VN', { hour12: false });
}

function errorText(err: unknown) {
  return err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại.';
}

function ModeBadge({ mode }: { mode: ApiMode }) {
  return mode === 'live' ? <Badge>Thật</Badge> : <Badge variant='secondary'>Thử nghiệm</Badge>;
}

function CopyButton({ value, label = 'Sao chép' }: { value: string; label?: string }) {
  return (
    <Button
      type='button'
      variant='outline'
      size='sm'
      onClick={() => {
        void navigator.clipboard.writeText(value);
        toast.success('Đã sao chép');
      }}
    >
      <Icons.copy className='mr-1 h-4 w-4' />
      {label}
    </Button>
  );
}

function parseIps(text: string) {
  return text
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** The full secret, once, with the warning that it will not show again. */
function SecretDialog({
  title,
  secret,
  note,
  onClose
}: {
  title: string;
  secret: string | null;
  note: string;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!secret} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{note}</DialogDescription>
        </DialogHeader>
        <div className='bg-muted rounded-md p-3 font-mono text-sm break-all'>{secret}</div>
        <DialogFooter>
          {secret && <CopyButton value={secret} />}
          <Button onClick={onClose}>Tôi đã lưu lại</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ------------------------------------------------------------------ keys

function KeysCard({ keys, enabled }: { keys: ApiKeyRow[]; enabled: boolean }) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [mode, setMode] = useState<ApiMode>('test');
  const [ips, setIps] = useState('');
  const [newKey, setNewKey] = useState<string | null>(null);
  const [editing, setEditing] = useState<ApiKeyRow | null>(null);
  const [editIps, setEditIps] = useState('');
  const [revoking, setRevoking] = useState<ApiKeyRow | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: apiAccessKeys.all });

  const create = useMutation({
    mutationFn: () => createApiKey({ name: name.trim(), mode, ipAllowlist: parseIps(ips) }),
    onSuccess: (row) => {
      setCreating(false);
      setName('');
      setIps('');
      setNewKey(row.key);
      void refresh();
    },
    onError: (err) => toast.error(errorText(err))
  });
  const save = useMutation({
    mutationFn: () => updateApiKey(editing!.id, { ipAllowlist: parseIps(editIps) }),
    onSuccess: () => {
      setEditing(null);
      toast.success('Đã lưu danh sách IP');
      void refresh();
    },
    onError: (err) => toast.error(errorText(err))
  });
  const revoke = useMutation({
    mutationFn: (id: number) => revokeApiKey(id),
    onSuccess: () => {
      setRevoking(null);
      toast.success('Đã thu hồi key. Mọi lệnh gọi bằng key này sẽ bị từ chối ngay.');
      void refresh();
    },
    onError: (err) => toast.error(errorText(err))
  });

  return (
    <Card>
      <CardHeader className='flex flex-row items-start justify-between gap-4'>
        <div className='space-y-1.5'>
          <CardTitle>API key</CardTitle>
          <CardDescription>
            Key thật (esk_live_) mua hàng bằng ví ký quỹ. Key thử nghiệm (esk_test_) chạy trên
            sandbox: đơn giả, không trừ tiền, webhook vẫn gửi như thật.
          </CardDescription>
        </div>
        <Button disabled={!enabled} onClick={() => setCreating(true)}>
          <Icons.add className='mr-1 h-4 w-4' />
          Tạo key
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tên</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>IP được phép</TableHead>
              <TableHead>Dùng lần cuối</TableHead>
              <TableHead className='text-right'>Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className='text-muted-foreground text-center'>
                  Chưa có key nào. Nên bắt đầu bằng một key thử nghiệm.
                </TableCell>
              </TableRow>
            )}
            {keys.map((k) => (
              <TableRow key={k.id} className={k.active ? '' : 'opacity-50'}>
                <TableCell className='font-medium'>{k.name}</TableCell>
                <TableCell>
                  <ModeBadge mode={k.mode} />
                </TableCell>
                <TableCell className='font-mono text-xs'>{k.maskedKey}</TableCell>
                <TableCell className='text-xs'>
                  {k.ipAllowlist.length ? k.ipAllowlist.join(', ') : 'Mọi IP'}
                </TableCell>
                <TableCell className='text-xs'>
                  {fmt(k.lastUsedAt)}
                  {k.lastUsedIp ? ` · ${k.lastUsedIp}` : ''}
                </TableCell>
                <TableCell className='space-x-2 text-right'>
                  {k.active ? (
                    <>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => {
                          setEditing(k);
                          setEditIps(k.ipAllowlist.join('\n'));
                        }}
                      >
                        Sửa IP
                      </Button>
                      <Button variant='destructive' size='sm' onClick={() => setRevoking(k)}>
                        Thu hồi
                      </Button>
                    </>
                  ) : (
                    <span className='text-muted-foreground text-xs'>
                      Đã thu hồi {fmt(k.revokedAt)}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tạo API key</DialogTitle>
            <DialogDescription>
              Key chỉ hiện đầy đủ một lần sau khi tạo. Hãy lưu vào máy chủ của bạn (biến môi
              trường), không đặt trong mã chạy trên trình duyệt hay app.
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='key-name'>Tên gợi nhớ</Label>
              <Input
                id='key-name'
                value={name}
                placeholder='Ví dụ: Website bán hàng'
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label>Loại key</Label>
              <div className='flex gap-2'>
                <Button
                  type='button'
                  variant={mode === 'test' ? 'default' : 'outline'}
                  onClick={() => setMode('test')}
                >
                  Thử nghiệm (sandbox)
                </Button>
                <Button
                  type='button'
                  variant={mode === 'live' ? 'default' : 'outline'}
                  onClick={() => setMode('live')}
                >
                  Thật (trừ ví)
                </Button>
              </div>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='key-ips'>Chỉ cho phép các IP này (không bắt buộc)</Label>
              <Textarea
                id='key-ips'
                rows={3}
                value={ips}
                placeholder={'203.0.113.10\n203.0.113.0/24'}
                onChange={(e) => setIps(e.target.value)}
              />
              <p className='text-muted-foreground text-xs'>
                Mỗi dòng một IP hoặc dải IPv4. Để trống thì gọi được từ mọi nơi. Nên điền IP máy chủ
                của bạn cho key thật.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setCreating(false)}>
              Huỷ
            </Button>
            <Button disabled={!name.trim() || create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? 'Đang tạo…' : 'Tạo key'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>IP được phép của “{editing?.name}”</DialogTitle>
            <DialogDescription>Để trống để cho phép mọi IP.</DialogDescription>
          </DialogHeader>
          <Textarea rows={5} value={editIps} onChange={(e) => setEditIps(e.target.value)} />
          <DialogFooter>
            <Button variant='outline' onClick={() => setEditing(null)}>
              Huỷ
            </Button>
            <Button disabled={save.isPending} onClick={() => save.mutate()}>
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!revoking} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Thu hồi key “{revoking?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Website đang dùng key này sẽ bị từ chối ngay lập tức. Không thể khôi phục key đã thu
              hồi, chỉ có thể tạo key mới.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={() => revoking && revoke.mutate(revoking.id)}>
              Thu hồi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SecretDialog
        title='API key mới'
        secret={newKey}
        note='Đây là lần duy nhất key hiện đầy đủ. Nếu làm mất, hãy thu hồi và tạo key khác.'
        onClose={() => setNewKey(null)}
      />
    </Card>
  );
}

// ------------------------------------------------------------------ webhooks

function DeliveriesDialog({ hook, onClose }: { hook: WebhookRow | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    ...webhookDeliveriesQueryOptions(hook?.id ?? 0),
    enabled: !!hook
  });
  const redeliver = useMutation({
    mutationFn: (deliveryId: number) => redeliverWebhook(hook!.id, deliveryId),
    onSuccess: (r) => {
      if (r.delivered) toast.success(`Gửi lại thành công (HTTP ${r.statusCode})`);
      else toast.error(`Gửi lại chưa được: ${r.error ?? 'không rõ lỗi'}`);
      void qc.invalidateQueries({ queryKey: apiAccessKeys.deliveries(hook!.id) });
    },
    onError: (err) => toast.error(errorText(err))
  });
  const statusLabel = { succeeded: 'Thành công', pending: 'Đang thử lại', failed: 'Thất bại' };
  return (
    <Dialog open={!!hook} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[85vh] overflow-y-auto sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>Lịch sử gửi webhook</DialogTitle>
          <DialogDescription className='break-all'>{hook?.url}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p className='text-muted-foreground text-sm'>Đang tải…</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sự kiện</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Lần thử</TableHead>
                <TableHead>Phản hồi</TableHead>
                <TableHead>Lần gửi cuối</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.data ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className='text-muted-foreground text-center'>
                    Chưa có lần gửi nào.
                  </TableCell>
                </TableRow>
              )}
              {(data?.data ?? []).map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className='font-mono text-xs'>{d.eventType}</div>
                    <div className='text-muted-foreground font-mono text-[11px]'>{d.eventId}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        d.status === 'succeeded'
                          ? 'default'
                          : d.status === 'failed'
                            ? 'destructive'
                            : 'secondary'
                      }
                    >
                      {statusLabel[d.status]}
                    </Badge>
                    {d.status === 'pending' && d.nextAttemptAt && (
                      <div className='text-muted-foreground mt-1 text-[11px]'>
                        Lần tới: {fmt(d.nextAttemptAt)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{d.attempts}</TableCell>
                  <TableCell className='max-w-[220px] text-xs break-words'>
                    {d.lastStatusCode ? `HTTP ${d.lastStatusCode}` : ''}
                    {d.lastError ? ` ${d.lastError}` : ''}
                  </TableCell>
                  <TableCell className='text-xs'>{fmt(d.lastAttemptAt)}</TableCell>
                  <TableCell>
                    {d.eventType !== 'webhook.test' ? (
                      <Button
                        size='sm'
                        variant='outline'
                        disabled={redeliver.isPending}
                        onClick={() => redeliver.mutate(d.id)}
                      >
                        Gửi lại
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
}

function WebhooksCard({
  hooks,
  eventTypes,
  enabled
}: {
  hooks: WebhookRow[];
  eventTypes: string[];
  enabled: boolean;
}) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [mode, setMode] = useState<ApiMode>('test');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [secret, setSecret] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<WebhookRow | null>(null);
  const [viewing, setViewing] = useState<WebhookRow | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: apiAccessKeys.all });
  const onError = (err: unknown) => toast.error(errorText(err));

  const create = useMutation({
    mutationFn: () =>
      createWebhook({
        mode,
        url: url.trim(),
        events,
        description: description.trim() || undefined
      }),
    onSuccess: (row) => {
      setCreating(false);
      setUrl('');
      setDescription('');
      setEvents([]);
      setSecret(row.secret ?? null);
      void refresh();
    },
    onError
  });
  const toggle = useMutation({
    mutationFn: (h: WebhookRow) => updateWebhook(h.id, { isActive: !h.isActive }),
    onSuccess: () => void refresh(),
    onError
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteWebhook(id),
    onSuccess: () => {
      setDeleting(null);
      void refresh();
    },
    onError
  });
  const test = useMutation({
    mutationFn: (id: number) => testWebhook(id),
    onSuccess: (r) =>
      r.delivered
        ? toast.success(`Máy chủ của bạn đã nhận (HTTP ${r.statusCode}, ${r.durationMs} ms)`)
        : toast.error(`Chưa gửi được: ${r.error ?? `HTTP ${r.statusCode}`}`),
    onError
  });
  const reveal = useMutation({
    mutationFn: (id: number) => revealWebhookSecret(id),
    onSuccess: (r) => setSecret(r.secret),
    onError
  });
  const rotate = useMutation({
    mutationFn: (id: number) => rotateWebhookSecret(id),
    onSuccess: (r) => setSecret(r.secret ?? null),
    onError
  });

  return (
    <Card>
      <CardHeader className='flex flex-row items-start justify-between gap-4'>
        <div className='space-y-1.5'>
          <CardTitle>Webhook</CardTitle>
          <CardDescription>
            esim.vn gọi vào địa chỉ của bạn khi đơn hoàn tất, eSIM có QR, khách kích hoạt, topup
            xong… Mỗi lần gửi có chữ ký HMAC-SHA256 trong header X-Esim-Signature. Gửi lỗi sẽ tự thử
            lại 8 lần trong khoảng 42 giờ.
          </CardDescription>
        </div>
        <Button disabled={!enabled} onClick={() => setCreating(true)}>
          <Icons.add className='mr-1 h-4 w-4' />
          Thêm webhook
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Địa chỉ</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Sự kiện</TableHead>
              <TableHead>Bật</TableHead>
              <TableHead className='text-right'>Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {hooks.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className='text-muted-foreground text-center'>
                  Chưa có webhook. Không có webhook thì bạn vẫn có thể hỏi GET /events định kỳ.
                </TableCell>
              </TableRow>
            )}
            {hooks.map((h) => (
              <TableRow key={h.id}>
                <TableCell className='max-w-[280px]'>
                  <div className='font-mono text-xs break-all'>{h.url}</div>
                  {h.description && (
                    <div className='text-muted-foreground text-xs'>{h.description}</div>
                  )}
                  {h.disabledReason && (
                    <div className='text-destructive text-xs'>{h.disabledReason}</div>
                  )}
                  {h.failureStreak > 0 && !h.disabledReason && (
                    <div className='text-xs text-amber-600'>
                      {h.failureStreak} lần gửi lỗi liên tiếp
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <ModeBadge mode={h.mode} />
                </TableCell>
                <TableCell className='text-xs'>
                  {h.events.includes('*') ? 'Tất cả' : h.events.join(', ')}
                </TableCell>
                <TableCell>
                  <Switch
                    checked={h.isActive}
                    disabled={toggle.isPending}
                    onCheckedChange={() => toggle.mutate(h)}
                  />
                </TableCell>
                <TableCell className='space-y-1 space-x-1 text-right'>
                  <Button size='sm' variant='outline' onClick={() => test.mutate(h.id)}>
                    <Icons.send className='mr-1 h-4 w-4' />
                    Gửi thử
                  </Button>
                  <Button size='sm' variant='outline' onClick={() => setViewing(h)}>
                    Lịch sử
                  </Button>
                  <Button size='sm' variant='outline' onClick={() => reveal.mutate(h.id)}>
                    Xem secret
                  </Button>
                  <Button size='sm' variant='outline' onClick={() => rotate.mutate(h.id)}>
                    Đổi secret
                  </Button>
                  <Button size='sm' variant='destructive' onClick={() => setDeleting(h)}>
                    <Icons.trash className='h-4 w-4' />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className='sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>Thêm webhook</DialogTitle>
            <DialogDescription>
              Địa chỉ phải là https:// công khai, trả về mã 2xx trong 10 giây.
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-4'>
            <div className='flex gap-2'>
              <Button
                type='button'
                variant={mode === 'test' ? 'default' : 'outline'}
                onClick={() => setMode('test')}
              >
                Sự kiện sandbox
              </Button>
              <Button
                type='button'
                variant={mode === 'live' ? 'default' : 'outline'}
                onClick={() => setMode('live')}
              >
                Sự kiện thật
              </Button>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='hook-url'>URL nhận webhook</Label>
              <Input
                id='hook-url'
                value={url}
                placeholder='https://shop-cua-ban.vn/webhooks/esim'
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='hook-desc'>Ghi chú (không bắt buộc)</Label>
              <Input
                id='hook-desc'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label>Sự kiện nhận (bỏ trống = nhận tất cả)</Label>
              <div className='grid gap-2'>
                {eventTypes.map((t) => (
                  <label key={t} className='flex items-start gap-2 text-sm'>
                    <Checkbox
                      checked={events.includes(t)}
                      onCheckedChange={(on) =>
                        setEvents((prev) => (on ? [...prev, t] : prev.filter((e) => e !== t)))
                      }
                    />
                    <span>
                      <span className='font-mono text-xs'>{t}</span>
                      <span className='text-muted-foreground'> — {EVENT_LABELS[t] ?? ''}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setCreating(false)}>
              Huỷ
            </Button>
            <Button disabled={!url.trim() || create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? 'Đang lưu…' : 'Lưu webhook'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá webhook này?</AlertDialogTitle>
            <AlertDialogDescription className='break-all'>
              {deleting?.url} sẽ không nhận sự kiện nữa. Các sự kiện vẫn xem được qua GET /events.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove.mutate(deleting.id)}>
              Xoá
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SecretDialog
        title='Signing secret của webhook'
        secret={secret}
        note='Dùng chuỗi này để kiểm tra chữ ký X-Esim-Signature. Đổi secret thì chữ ký cũ hết hiệu lực ngay.'
        onClose={() => setSecret(null)}
      />
      <DeliveriesDialog hook={viewing} onClose={() => setViewing(null)} />
    </Card>
  );
}

// ------------------------------------------------------------------ logs

function LogsCard() {
  const [onlyErrors, setOnlyErrors] = useState(false);
  const { data, isLoading, refetch, isFetching } = useQuery(apiLogsQueryOptions(onlyErrors));
  return (
    <Card>
      <CardHeader className='flex flex-row items-start justify-between gap-4'>
        <div className='space-y-1.5'>
          <CardTitle>Nhật ký gọi API</CardTitle>
          <CardDescription>
            200 lần gọi gần nhất, lưu 30 ngày. Khi báo lỗi cho esim.vn, gửi kèm mã requestId.
          </CardDescription>
        </div>
        <div className='flex items-center gap-3'>
          <label className='flex items-center gap-2 text-sm'>
            <Switch checked={onlyErrors} onCheckedChange={setOnlyErrors} />
            Chỉ lỗi
          </label>
          <Button variant='outline' size='sm' disabled={isFetching} onClick={() => void refetch()}>
            <Icons.refresh className='h-4 w-4' />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian</TableHead>
              <TableHead>Lệnh</TableHead>
              <TableHead>Kết quả</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>IP</TableHead>
              <TableHead>requestId</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} className='text-muted-foreground text-center'>
                  Đang tải…
                </TableCell>
              </TableRow>
            )}
            {!isLoading && (data ?? []).length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className='text-muted-foreground text-center'>
                  Chưa có lần gọi nào.
                </TableCell>
              </TableRow>
            )}
            {(data ?? []).map((l) => (
              <TableRow key={l.id}>
                <TableCell className='text-xs whitespace-nowrap'>{fmt(l.createdAt)}</TableCell>
                <TableCell className='font-mono text-xs'>
                  {l.method} {l.path.replace('/api/v1/partner-api', '')}
                </TableCell>
                <TableCell>
                  <Badge variant={l.statusCode < 400 ? 'secondary' : 'destructive'}>
                    {l.statusCode}
                  </Badge>
                  {l.errorCode && <span className='ml-1 font-mono text-xs'>{l.errorCode}</span>}
                  <span className='text-muted-foreground ml-1 text-xs'>{l.durationMs} ms</span>
                </TableCell>
                <TableCell className='text-xs'>
                  {l.keyName ?? '—'} <ModeBadge mode={l.mode} />
                </TableCell>
                <TableCell className='text-xs'>{l.ip ?? '—'}</TableCell>
                <TableCell className='font-mono text-[11px]'>{l.requestId}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ------------------------------------------------------------------ page

export function PortalApiView() {
  const { data, isLoading, error } = useQuery(apiAccessQueryOptions());
  if (isLoading) return <p className='text-muted-foreground text-sm'>Đang tải…</p>;
  if (error || !data) {
    return <p className='text-destructive text-sm'>{errorText(error)}</p>;
  }
  const enabled = data.access.enabled && data.access.eligible;
  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            Trạng thái kết nối
            {enabled ? <Badge>Đã bật</Badge> : <Badge variant='secondary'>Chưa bật</Badge>}
          </CardTitle>
          <CardDescription>
            {enabled
              ? 'Tài khoản đã được mở API. Tạo một key thử nghiệm, làm theo tài liệu, khi chạy ổn thì tạo key thật.'
              : data.access.eligible
                ? 'Tài khoản chưa được mở API. Liên hệ esim.vn (mục Hỗ trợ) để được bật, sau đó quay lại đây tạo key.'
                : 'API dành cho đối tác phân phối mua eSIM bằng ví ký quỹ.'}
          </CardDescription>
        </CardHeader>
        <CardContent className='flex flex-wrap items-center gap-3'>
          <code className='bg-muted rounded px-2 py-1 text-sm'>{PARTNER_API_BASE_URL}</code>
          <CopyButton value={PARTNER_API_BASE_URL} label='Sao chép URL' />
          <Button asChild variant='outline' size='sm'>
            <Link href='/dashboard/portal/api/docs'>
              <Icons.page className='mr-1 h-4 w-4' />
              Tài liệu API
            </Link>
          </Button>
          <span className='text-muted-foreground text-xs'>
            Giới hạn: {data.rateLimits.default} lệnh/phút, đặt đơn và topup {data.rateLimits.write}
            /phút, tra dung lượng {data.rateLimits.supplier}/phút cho mỗi key.
          </span>
        </CardContent>
      </Card>

      <Tabs defaultValue='keys'>
        <TabsList>
          <TabsTrigger value='keys'>API key</TabsTrigger>
          <TabsTrigger value='webhooks'>Webhook</TabsTrigger>
          <TabsTrigger value='logs'>Nhật ký</TabsTrigger>
        </TabsList>
        <TabsContent value='keys' className='mt-4'>
          <KeysCard keys={data.keys} enabled={enabled} />
        </TabsContent>
        <TabsContent value='webhooks' className='mt-4'>
          <WebhooksCard hooks={data.webhooks} eventTypes={data.eventTypes} enabled={enabled} />
        </TabsContent>
        <TabsContent value='logs' className='mt-4'>
          <LogsCard />
        </TabsContent>
      </Tabs>
    </div>
  );
}
