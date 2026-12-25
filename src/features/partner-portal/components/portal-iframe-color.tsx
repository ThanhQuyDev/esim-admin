'use client';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** esim.vn's own yellow: what an iframe shows with no colour of its own. */
export const ESIM_YELLOW = '#fff500';

export const COLOR_PRESETS = [
  { value: ESIM_YELLOW, label: 'Vàng esim.vn' },
  { value: '#2563eb', label: 'Xanh dương' },
  { value: '#0d9488', label: 'Xanh ngọc' },
  { value: '#16a34a', label: 'Xanh lá' },
  { value: '#f97316', label: 'Cam' },
  { value: '#dc2626', label: 'Đỏ' },
  { value: '#db2777', label: 'Hồng' },
  { value: '#7c3aed', label: 'Tím' },
  { value: '#111827', label: 'Đen' }
];

const HEX = /^#[0-9a-f]{6}$/i;

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    })
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}

/** Black or white text on the colour — the same rule the iframe uses. */
export function textOn(hex: string): '#000' | '#fff' {
  const l = luminance(hex);
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? '#000' : '#fff';
}

/** A colour so pale a button of it hardly shows on the iframe's white page. */
export function tooPale(hex: string): boolean {
  return HEX.test(hex) && 1.05 / (luminance(hex) + 0.05) < 1.15 && hex !== ESIM_YELLOW;
}

export function isHex(value: string): boolean {
  return HEX.test(value);
}

/**
 * The iframe's main colour (iframe-kol-v36): a few ready ones, any other by
 * the browser's picker or as #rrggbb, and a sample button in it.
 */
export function IframeColorPicker({
  value,
  onChange,
  idPrefix
}: {
  value: string;
  onChange: (color: string) => void;
  idPrefix: string;
}) {
  const valid = isHex(value);
  const shown = valid ? value.toLowerCase() : ESIM_YELLOW;
  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap gap-2'>
        {COLOR_PRESETS.map((p) => (
          <button
            key={p.value}
            type='button'
            title={p.label}
            aria-label={p.label}
            aria-pressed={shown === p.value}
            onClick={() => onChange(p.value)}
            className={cn(
              'h-8 w-8 rounded-full border shadow-sm transition',
              shown === p.value ? 'ring-foreground ring-2 ring-offset-2' : 'hover:scale-110'
            )}
            style={{ background: p.value }}
          />
        ))}
      </div>
      <div className='flex flex-wrap items-center gap-3'>
        <input
          id={`${idPrefix}-picker`}
          type='color'
          aria-label='Chọn màu khác'
          value={shown}
          onChange={(e) => onChange(e.target.value)}
          className='h-9 w-12 cursor-pointer rounded border bg-transparent p-1'
        />
        <Input
          aria-label='Mã màu'
          value={value}
          maxLength={7}
          onChange={(e) => {
            const v = e.target.value.trim();
            onChange(v.startsWith('#') || v === '' ? v : `#${v}`);
          }}
          className={cn('w-28 font-mono', !valid && value && 'border-destructive')}
        />
        <span
          className='inline-flex h-9 items-center rounded-full px-5 text-sm font-medium'
          style={{ background: shown, color: textOn(shown), border: '1px solid rgba(0,0,0,.08)' }}
        >
          Mua ngay
        </span>
      </div>
      {tooPale(shown) && (
        <p className='text-xs text-amber-700 dark:text-amber-300'>
          Màu này rất nhạt, nút sẽ khó thấy trên nền trắng của iframe.
        </p>
      )}
    </div>
  );
}
