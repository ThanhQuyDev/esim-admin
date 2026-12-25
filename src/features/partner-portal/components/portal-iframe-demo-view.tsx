'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { updateLinkMutation } from '../api/mutations';
import { myFilteredLinksQueryOptions, partnerPortalKeys } from '../api/queries';
import { ESIM_YELLOW, IframeColorPicker, isHex } from './portal-iframe-color';
import { iframeUrl } from './portal-iframe-view';

type Device = 'desktop' | 'mobile';
type Lang = 'vi' | 'en';

/** The partner's site as the demo shows it: the first site they declared. */
function siteOf(domains: string[] | undefined): string {
  const first = (domains ?? [])[0];
  if (!first) return 'https://trang-web-cua-ban.com';
  return first.replace('*.', 'www.');
}

const ARTICLE = {
  vi: {
    title: 'Kinh nghiệm du lịch: mua eSIM trước khi bay',
    body: 'Có eSIM, bạn có mạng ngay khi máy bay hạ cánh, không cần tìm quầy SIM hay đổi thẻ. Chọn điểm đến và gói phù hợp ngay bên dưới, mã QR được gửi về email trong vài phút.',
    after: 'Phần bài viết tiếp theo của bạn…'
  },
  en: {
    title: 'Travel tip: get your eSIM before you fly',
    body: 'With an eSIM you are online the moment you land, no SIM counter, no swapping cards. Pick your destination and plan below; the QR code arrives by email within minutes.',
    after: 'The rest of your article…'
  }
} as const;

/**
 * "Demo iframe" (iframe-kol-v36): the KOL's own iframe, live, inside a mock of
 * their website — on a computer or a phone, in Vietnamese or English. The
 * storefront lets this portal frame the iframe and treats it as a preview: no
 * click is recorded and nothing bought here is credited.
 */
export function PortalIframeDemoView() {
  const { data: iframes = [], isLoading } = useQuery(
    myFilteredLinksQueryOptions({ kind: 'iframe', status: 'live' })
  );
  const [id, setId] = useState<number | null>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [lang, setLang] = useState<Lang>('vi');
  const [reload, setReload] = useState(0);
  const params = useSearchParams();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (id !== null || !iframes.length) return;
    // From the Iframe page's "Xem màu này trong demo": that iframe.
    const asked = Number(params.get('id'));
    setId(iframes.some((l) => l.id === asked) ? asked : iframes[0].id);
  }, [id, iframes, params]);
  const link = useMemo(() => iframes.find((l) => l.id === id) ?? iframes[0], [iframes, id]);

  // The colour being tried: the saved one, or the one the Iframe page sent.
  const [color, setColor] = useState('');
  useEffect(() => {
    if (!link) return;
    const asked = `#${params.get('theme') ?? ''}`;
    setColor(
      link.id === Number(params.get('id')) && isHex(asked)
        ? asked.toLowerCase()
        : (link.embedColor ?? ESIM_YELLOW)
    );
  }, [link, params]);
  // The iframe reloads with it once the picker rests.
  const [shownColor, setShownColor] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setShownColor(isHex(color) ? color.toLowerCase() : ''), 400);
    return () => clearTimeout(t);
  }, [color]);
  const save = useMutation({
    ...updateLinkMutation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerPortalKeys.links() });
      toast.success('Đã lưu màu. Khách thấy màu mới sau khoảng 1 phút.');
    },
    onError: (e: Error) => toast.error(e.message || 'Không lưu được màu.')
  });

  if (isLoading) return <p className='text-muted-foreground text-sm'>Đang tải…</p>;
  if (!link) {
    return (
      <Card>
        <CardContent className='space-y-3 py-8 text-center'>
          <p className='font-medium'>Bạn chưa có iframe nào để xem demo.</p>
          <p className='text-muted-foreground text-sm'>
            Tạo một iframe và khai trang web sẽ nhúng, rồi quay lại đây để xem nó hiện ra thế nào.
          </p>
          <Button asChild>
            <Link href='/dashboard/portal/iframe'>Tạo iframe</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const pageUrl = iframeUrl(link.code, lang);
  const src = shownColor ? `${pageUrl}?theme=${shownColor.slice(1)}` : pageUrl;
  const savedColor = link.embedColor ?? ESIM_YELLOW;
  const site = siteOf(link.embedDomains);
  const text = ARTICLE[lang];
  const active = link.status === 'active';

  const frame = (
    <iframe
      key={`${src}-${reload}-${device}`}
      src={src}
      title='Demo iframe esim.vn'
      sandbox='allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox'
      className='block w-full border-0 bg-white'
      style={{ height: device === 'mobile' ? 640 : 760 }}
      allow='clipboard-write'
    />
  );

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center gap-2'>
        {iframes.length > 1 && (
          <Select value={String(link.id)} onValueChange={(v) => setId(Number(v))}>
            <SelectTrigger className='w-56'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {iframes.map((l) => (
                <SelectItem key={l.id} value={String(l.id)}>
                  {l.label} ({l.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className='flex gap-1'>
          <Button
            size='sm'
            variant={device === 'desktop' ? 'default' : 'outline'}
            onClick={() => setDevice('desktop')}
          >
            Máy tính
          </Button>
          <Button
            size='sm'
            variant={device === 'mobile' ? 'default' : 'outline'}
            onClick={() => setDevice('mobile')}
          >
            Điện thoại
          </Button>
        </div>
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
        <Button size='sm' variant='outline' onClick={() => setReload((n) => n + 1)}>
          Tải lại
        </Button>
        <Button size='sm' variant='outline' asChild>
          <a href={src} target='_blank' rel='noopener noreferrer'>
            Mở trong tab mới
          </a>
        </Button>
      </div>

      <Card>
        <CardContent className='flex flex-wrap items-end justify-between gap-4 py-4'>
          <div className='space-y-2'>
            <p className='text-sm font-medium'>Màu chủ đạo</p>
            <IframeColorPicker idPrefix='demo' value={color} onChange={setColor} />
          </div>
          <div className='flex gap-2'>
            <Button
              size='sm'
              variant='outline'
              disabled={color.toLowerCase() === savedColor}
              onClick={() => setColor(savedColor)}
            >
              Về màu đã lưu
            </Button>
            <Button
              size='sm'
              disabled={!isHex(color) || color.toLowerCase() === savedColor || save.isPending}
              onClick={() =>
                save.mutate({
                  id: link.id,
                  data: {
                    embedColor: color.toLowerCase() === ESIM_YELLOW ? null : color.toLowerCase()
                  }
                })
              }
            >
              Lưu màu này
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className='rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100'>
        Đây là bản xem thử: lượt xem và đơn mua ở đây không được tính hoa hồng. Khách thật sẽ thấy
        iframe này trên{' '}
        {(link.embedDomains ?? []).length
          ? (link.embedDomains ?? []).join(', ')
          : 'trang web bạn khai'}
        .
        {!active && (
          <>
            {' '}
            <Badge variant='destructive' className='ml-1'>
              {link.status === 'suspended' ? 'Bị đình chỉ' : 'Đang tắt'}
            </Badge>{' '}
            iframe đang không hoạt động nên sẽ không hiện ra.
          </>
        )}
      </div>

      {device === 'desktop' ? (
        <div className='overflow-hidden rounded-xl border shadow-sm'>
          <div className='bg-muted flex items-center gap-2 border-b px-3 py-2'>
            <span className='h-3 w-3 rounded-full bg-red-400' />
            <span className='h-3 w-3 rounded-full bg-amber-400' />
            <span className='h-3 w-3 rounded-full bg-green-400' />
            <div className='bg-background text-muted-foreground ml-3 flex-1 truncate rounded-md px-3 py-1 text-xs'>
              {site}/bai-viet/mua-esim-du-lich
            </div>
          </div>
          <div className='bg-white text-neutral-900'>
            <div className='flex items-center justify-between border-b px-8 py-4'>
              <span className='text-lg font-bold'>{link.label}</span>
              <span className='hidden gap-6 text-sm text-neutral-500 sm:flex'>
                <span>{lang === 'en' ? 'Home' : 'Trang chủ'}</span>
                <span>{lang === 'en' ? 'Travel' : 'Du lịch'}</span>
                <span>{lang === 'en' ? 'Contact' : 'Liên hệ'}</span>
              </span>
            </div>
            <div className='mx-auto max-w-5xl space-y-3 px-8 py-6'>
              <h2 className='text-2xl font-bold'>{text.title}</h2>
              <p className='leading-relaxed text-neutral-600'>{text.body}</p>
            </div>
            <div className='mx-auto max-w-5xl px-8 pb-6'>{frame}</div>
            <p className='mx-auto max-w-5xl px-8 pb-8 text-neutral-400'>{text.after}</p>
          </div>
        </div>
      ) : (
        <div className='flex justify-center'>
          <div className='w-[406px] rounded-[2.5rem] border-[8px] border-neutral-800 bg-neutral-800 shadow-lg'>
            <div className='overflow-hidden rounded-[2rem] bg-white text-neutral-900'>
              <div className='flex justify-center bg-white pt-2 pb-1'>
                <span className='h-1.5 w-20 rounded-full bg-neutral-300' />
              </div>
              <div className='truncate border-b bg-neutral-100 px-3 py-1.5 text-center text-[11px] text-neutral-500'>
                {site.replace(/^https?:\/\//, '')}
              </div>
              <div className='h-[720px] overflow-y-auto'>
                <div className='border-b px-4 py-3 font-bold'>{link.label}</div>
                <div className='space-y-2 px-4 py-4'>
                  <h2 className='text-lg leading-snug font-bold'>{text.title}</h2>
                  <p className='text-sm leading-relaxed text-neutral-600'>{text.body}</p>
                </div>
                {frame}
                <p className='px-4 py-6 text-sm text-neutral-400'>{text.after}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
