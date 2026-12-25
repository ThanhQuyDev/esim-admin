'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ESIM_YELLOW, IframeColorPicker, isHex } from './portal-iframe-color';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { formatVnd } from '@/lib/format';
import { createLinkMutation, updateLinkMutation } from '../api/mutations';
import { myFilteredLinksQueryOptions, partnerPortalKeys } from '../api/queries';
import type { MyLink } from '../api/types';

/** The storefront the iframe is served from (beta has its own). */
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://esim.vn').replace(/\/+$/, '');

const MAX_DOMAINS = 10;

/** One site per line (or comma); blank lines dropped. The API checks each. */
function parseDomains(text: string): string[] {
  return text
    .split(/[\n,]+/)
    .map((d) => d.trim())
    .filter(Boolean);
}

export function iframeUrl(code: string, lang: 'vi' | 'en'): string {
  return `${SITE}${lang === 'en' ? '/en' : ''}/embed/${code}`;
}

/** The code the partner pastes into their page (spec v28.3.5, "Mã nhúng gợi ý"). */
export function embedSnippet(code: string, lang: 'vi' | 'en'): string {
  const title = lang === 'en' ? 'Travel eSIM' : 'eSIM du lịch';
  return `<iframe src="${iframeUrl(code, lang)}" title="${title}" style="display:block;width:100%;height:100vh;min-height:600px;border:0" loading="lazy" allow="clipboard-write"></iframe>`;
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${what}.`);
  } catch {
    toast.error('Không sao chép được, hãy chọn và sao chép bằng tay.');
  }
}

function IframeCard({ link }: { link: MyLink }) {
  const queryClient = useQueryClient();
  const [domains, setDomains] = useState((link.embedDomains ?? []).join('\n'));
  const [lang, setLang] = useState<'vi' | 'en'>('vi');
  const saved = (link.embedDomains ?? []).join('\n');
  const savedColor = link.embedColor ?? ESIM_YELLOW;
  const [color, setColor] = useState(savedColor);
  const update = useMutation({
    ...updateLinkMutation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerPortalKeys.links() });
      toast.success('Đã lưu.');
    },
    onError: (e: Error) => toast.error(e.message || 'Không lưu được.')
  });
  const snippet = embedSnippet(link.code, lang);
  const active = link.status === 'active';

  return (
    <Card>
      <CardHeader className='flex flex-row items-start justify-between gap-4 space-y-0'>
        <div className='space-y-1'>
          <CardTitle className='text-base'>{link.label}</CardTitle>
          <CardDescription>
            Mã <span className='font-mono'>{link.code}</span>
          </CardDescription>
        </div>
        <div className='flex items-center gap-3'>
          {link.status === 'suspended' ? (
            <Badge variant='destructive'>Bị đình chỉ</Badge>
          ) : (
            <Badge variant={active ? 'default' : 'secondary'}>
              {active ? 'Đang bật' : 'Đã tắt'}
            </Badge>
          )}
          <Switch
            checked={active}
            disabled={link.status === 'suspended' || update.isPending}
            aria-label={active ? 'Tắt iframe' : 'Bật iframe'}
            onCheckedChange={(on) => update.mutate({ id: link.id, data: { isActive: on } })}
          />
        </div>
      </CardHeader>
      <CardContent className='space-y-5'>
        <div className='grid grid-cols-3 gap-3 text-sm'>
          <div className='rounded-lg border p-3'>
            <div className='text-muted-foreground'>Lượt xem</div>
            <div className='text-lg font-medium'>
              {link.periodValidClicks ?? link.periodClicks ?? 0}
            </div>
          </div>
          <div className='rounded-lg border p-3'>
            <div className='text-muted-foreground'>Đơn hàng</div>
            <div className='text-lg font-medium'>{link.periodOrders ?? 0}</div>
          </div>
          <div className='rounded-lg border p-3'>
            <div className='text-muted-foreground'>Hoa hồng</div>
            <div className='text-lg font-medium'>
              {formatVnd(Number(link.periodCommissionVnd ?? 0))}
            </div>
          </div>
        </div>

        <div className='space-y-2'>
          <Label htmlFor={`dom-${link.id}`}>Trang web được nhúng</Label>
          <Textarea
            id={`dom-${link.id}`}
            rows={3}
            value={domains}
            onChange={(e) => setDomains(e.target.value)}
            placeholder={'blog-cua-ban.com\n*.trang-cua-ban.vn'}
          />
          <p className='text-muted-foreground text-xs'>
            Mỗi dòng một tên miền (tối đa {MAX_DOMAINS}), chỉ https. Dùng *.ten-mien.com cho mọi tên
            miền con. Iframe chỉ hiện trên đúng các trang này; trang khác sẽ bị trình duyệt chặn.
          </p>
          <Button
            size='sm'
            disabled={domains === saved || update.isPending}
            onClick={() =>
              update.mutate({
                id: link.id,
                data: { embedDomains: parseDomains(domains) }
              })
            }
          >
            Lưu tên miền
          </Button>
        </div>

        <div className='space-y-2'>
          <Label>Màu chủ đạo</Label>
          <p className='text-muted-foreground text-xs'>
            Màu của nút mua, thanh toán và các ô đang chọn trong iframe, cho hợp với trang web của
            bạn. Chữ trên nút tự chuyển đen hoặc trắng cho dễ đọc.
          </p>
          <IframeColorPicker idPrefix={`c-${link.id}`} value={color} onChange={setColor} />
          <div className='flex flex-wrap gap-2'>
            <Button
              size='sm'
              disabled={!isHex(color) || color.toLowerCase() === savedColor || update.isPending}
              onClick={() =>
                update.mutate({
                  id: link.id,
                  data: {
                    embedColor: color.toLowerCase() === ESIM_YELLOW ? null : color.toLowerCase()
                  }
                })
              }
            >
              Lưu màu
            </Button>
            <Button size='sm' variant='outline' asChild>
              <Link
                href={`/dashboard/portal/iframe-demo?id=${link.id}${
                  isHex(color) ? `&theme=${color.slice(1).toLowerCase()}` : ''
                }`}
              >
                Xem màu này trong demo
              </Link>
            </Button>
          </div>
        </div>

        <div className='space-y-2'>
          <div className='flex items-center justify-between gap-2'>
            <Label>Mã nhúng</Label>
            <div className='flex gap-1'>
              <Button
                size='sm'
                variant={lang === 'vi' ? 'default' : 'outline'}
                onClick={() => setLang('vi')}
              >
                Tiếng Việt
              </Button>
              <Button
                size='sm'
                variant={lang === 'en' ? 'default' : 'outline'}
                onClick={() => setLang('en')}
              >
                English
              </Button>
            </div>
          </div>
          <pre className='bg-muted overflow-x-auto rounded-lg p-3 text-xs whitespace-pre-wrap break-all'>
            {snippet}
          </pre>
          <div className='flex flex-wrap gap-2'>
            <Button size='sm' variant='outline' onClick={() => copy(snippet, 'mã nhúng')}>
              Sao chép mã nhúng
            </Button>
            <Button size='sm' variant='outline' asChild>
              <Link href='/dashboard/portal/iframe-demo'>Xem demo</Link>
            </Button>
            <Button size='sm' variant='outline' asChild>
              <a href={iframeUrl(link.code, lang)} target='_blank' rel='noopener noreferrer'>
                Mở trong tab mới
              </a>
            </Button>
          </div>
          <p className='text-muted-foreground text-xs'>
            Dán mã này vào trang của bạn. Khách mua trong iframe được tính cho bạn theo hạng hoa
            hồng hiện tại, kể cả khi họ nhập mã giảm giá của người khác.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * "Iframe bán hàng" (iframe-kol-v36): the partner's embeddable shop — its
 * sites, the code to paste, a preview, and what it sold.
 */
export function PortalIframeView() {
  const queryClient = useQueryClient();
  const { data: iframes = [], isLoading } = useQuery(
    myFilteredLinksQueryOptions({ kind: 'iframe', status: 'live' })
  );
  const [label, setLabel] = useState('');
  const [domains, setDomains] = useState('');
  const create = useMutation({
    ...createLinkMutation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerPortalKeys.links() });
      setLabel('');
      setDomains('');
      toast.success('Đã tạo iframe.');
    },
    onError: (e: Error) => toast.error(e.message || 'Không tạo được iframe.')
  });

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Tạo iframe mới</CardTitle>
          <CardDescription>
            Nhúng cửa hàng eSIM của esim.vn vào trang web của bạn. Mỗi đơn mua trong iframe được
            tính hoa hồng cho bạn.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-3'>
          <div className='space-y-2'>
            <Label htmlFor='ifr-label'>Tên gợi nhớ</Label>
            <Input
              id='ifr-label'
              value={label}
              maxLength={120}
              onChange={(e) => setLabel(e.target.value)}
              placeholder='Blog du lịch'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='ifr-domains'>Trang web được nhúng</Label>
            <Textarea
              id='ifr-domains'
              rows={3}
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
              placeholder={'blog-cua-ban.com\n*.trang-cua-ban.vn'}
            />
          </div>
          <Button
            disabled={!label.trim() || !parseDomains(domains).length || create.isPending}
            onClick={() =>
              create.mutate({
                label: label.trim(),
                kind: 'iframe',
                embedDomains: parseDomains(domains)
              })
            }
          >
            Tạo iframe
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <p className='text-muted-foreground text-sm'>Đang tải…</p>
      ) : iframes.length === 0 ? (
        <p className='text-muted-foreground text-sm'>Bạn chưa có iframe nào.</p>
      ) : (
        iframes.map((link) => <IframeCard key={link.id} link={link} />)
      )}
    </div>
  );
}
