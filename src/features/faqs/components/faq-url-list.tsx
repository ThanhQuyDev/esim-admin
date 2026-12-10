'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';

/** The rows to edit: the question's pages, or one empty row to start with. */
export function faqUrlRows(faq?: { url?: string | null; urls?: string[] | null }): string[] {
  const urls = faq?.urls?.length ? faq.urls : faq?.url ? [faq.url] : [];
  return urls.length ? [...urls] : [''];
}

/** What is saved: the filled rows, trimmed, each once. */
export function faqUrlsToSave(rows: string[]): string[] {
  const out: string[] = [];
  for (const row of rows) {
    const value = row.trim();
    if (value && !out.includes(value)) out.push(value);
  }
  return out;
}

/**
 * One question on several pages (vande-0612 #040): a row per page, with a
 * button to add a row and one to remove each.
 */
export function FaqUrlListField({
  value,
  onChange
}: {
  value: string[];
  onChange: (rows: string[]) => void;
}) {
  const rows = value.length ? value : [''];
  const set = (index: number, text: string) =>
    onChange(rows.map((row, i) => (i === index ? text : row)));
  const remove = (index: number) => {
    const next = rows.filter((_, i) => i !== index);
    onChange(next.length ? next : ['']);
  };

  return (
    <div className='space-y-2' data-testid='faq-url-list'>
      <Label>URL liên kết</Label>
      {rows.map((row, index) => (
        <div key={index} className='flex items-center gap-2'>
          <Input
            value={row}
            onChange={(e) => set(index, e.target.value)}
            placeholder='/esim-nhat-ban'
            aria-label={`URL liên kết ${index + 1}`}
            data-testid={`faq-url-${index}`}
          />
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={() => remove(index)}
            disabled={rows.length === 1 && !row}
            aria-label='Xoá dòng URL'
            title='Xoá dòng URL'
            data-testid={`faq-url-remove-${index}`}
          >
            <Icons.trash className='h-4 w-4' />
          </Button>
        </div>
      ))}
      <Button
        type='button'
        variant='outline'
        size='sm'
        onClick={() => onChange([...rows, ''])}
        data-testid='faq-url-add'
      >
        <Icons.add className='mr-1 h-4 w-4' /> Thêm URL
      </Button>
      <p className='text-muted-foreground text-xs'>
        Câu hỏi hiện trên mọi trang có trong danh sách, ví dụ trang chủ “/home”, trang quốc gia
        “/esim-nhat-ban”, trang khu vực.
      </p>
    </div>
  );
}
