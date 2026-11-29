'use client';

/**
 * "Tài liệu API": the partner API reference, from `public/partner-api/tai-lieu-api.md`
 * (a copy of `docs/partner-api/README.md` in the backend repo). Our own file,
 * so it is rendered as it is; the same file is offered for download, to hand
 * to the partner's developer.
 */

import { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';

import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import './portal-api-docs.css';

const DOC_URL = '/partner-api/tai-lieu-api.md';

function slug(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function PortalApiDocsView() {
  const [source, setSource] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(DOC_URL)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(setSource)
      .catch(() => setFailed(true));
  }, []);

  const { html, toc } = useMemo(() => {
    if (!source) return { html: '', toc: [] as { id: string; text: string; level: number }[] };
    const toc: { id: string; text: string; level: number }[] = [];
    const renderer = new marked.Renderer();
    renderer.heading = function ({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      const plain = text.replace(/<[^>]+>/g, '');
      const id = slug(plain);
      if (depth === 2 || depth === 3) toc.push({ id, text: plain, level: depth });
      return `<h${depth} id="${id}">${text}</h${depth}>`;
    };
    const html = marked.parse(source, { renderer, gfm: true, async: false }) as string;
    return { html, toc };
  }, [source]);

  if (failed) {
    return <p className='text-destructive text-sm'>Chưa tải được tài liệu. Thử tải lại trang.</p>;
  }
  if (!source) return <p className='text-muted-foreground text-sm'>Đang tải tài liệu…</p>;

  return (
    <div className='flex gap-8'>
      <aside className='sticky top-4 hidden max-h-[85vh] w-64 shrink-0 overflow-y-auto lg:block'>
        <Button asChild variant='outline' size='sm' className='mb-4 w-full'>
          <a href={DOC_URL} download='tai-lieu-api-esim-vn.md'>
            <Icons.download className='mr-1 h-4 w-4' />
            Tải file tài liệu (.md)
          </a>
        </Button>
        <nav className='space-y-1 text-sm'>
          {toc.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              className={`text-muted-foreground hover:text-foreground block ${t.level === 3 ? 'pl-3 text-xs' : 'font-medium'}`}
            >
              {t.text}
            </a>
          ))}
        </nav>
      </aside>
      <article className='api-docs min-w-0 flex-1' dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
