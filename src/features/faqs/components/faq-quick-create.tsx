'use client';

import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { SimilarItemsHint } from '@/components/similar-items-hint';
import { MinimalTiptapEditor } from '@/components/minimal-tiptap-editor';
import { createFaqMutation } from '../api/mutations';
import { useSimilarFaqs } from './use-similar-faqs';

/**
 * Write a question for the post without leaving it (vande-0612 #040). Saved
 * straight to the FAQ list — tied to the post's page, so no URL to type — and
 * ticked for the post at once. Not a <form>: it sits inside the post's own.
 */
export function FaqQuickCreate({
  postUrl,
  defaultLanguage,
  onCreated
}: {
  /** "/blog/<slug>" or "/en/blog/<slug>"; empty while the post has no slug. */
  postUrl: string;
  defaultLanguage: 'vi' | 'en';
  onCreated: (faqId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState<'vi' | 'en'>(defaultLanguage);
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const answerRef = useRef('');
  // A new editor per question: it keeps its own content otherwise.
  const [editorKey, setEditorKey] = useState(0);

  const { data: existing = [] } = useSimilarFaqs(open);

  const mutation = useMutation({
    ...createFaqMutation,
    onSuccess: (faq) => {
      toast.success('Đã lưu câu hỏi và chọn cho bài viết');
      onCreated(String(faq.id));
      setQuestion('');
      setSortOrder('0');
      setIsActive(true);
      answerRef.current = '';
      setEditorKey((k) => k + 1);
    },
    onError: (e) => toast.error(e.message || 'Lưu câu hỏi thất bại')
  });

  const save = () => {
    const answer = answerRef.current.replace(/<p>\s*<\/p>/g, '').trim();
    if (question.trim().length < 2) {
      toast.error('Nhập câu hỏi');
      return;
    }
    if (!answer) {
      toast.error('Nhập câu trả lời');
      return;
    }
    mutation.mutate({
      question: question.trim(),
      answer: answerRef.current,
      language,
      sortOrder: Number(sortOrder) || 0,
      isActive,
      urls: postUrl ? [postUrl] : []
    });
  };

  if (!open) {
    return (
      <Button
        type='button'
        variant='outline'
        size='sm'
        onClick={() => {
          setLanguage(defaultLanguage);
          setOpen(true);
        }}
        data-testid='faq-quick-open'
      >
        <Icons.add className='mr-1 h-4 w-4' /> Tạo câu hỏi mới cho bài này
      </Button>
    );
  }

  return (
    <div className='bg-muted/30 space-y-4 rounded-md border p-4' data-testid='faq-quick-create'>
      <div className='flex items-center justify-between'>
        <p className='text-sm font-medium'>Câu hỏi mới</p>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={() => setOpen(false)}
          aria-label='Đóng'
        >
          <Icons.close className='h-4 w-4' />
        </Button>
      </div>
      <div className='space-y-2'>
        <Label htmlFor='faq-quick-question'>
          Câu hỏi <span className='text-destructive'>*</span>
        </Label>
        <Input
          id='faq-quick-question'
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder='Làm thế nào để...?'
          data-testid='faq-quick-question'
        />
        <SimilarItemsHint text={question} items={existing} noun='câu hỏi' />
      </div>
      <div className='space-y-2'>
        <Label>
          Câu trả lời <span className='text-destructive'>*</span>
        </Label>
        <MinimalTiptapEditor
          key={editorKey}
          content=''
          onChange={(html) => {
            answerRef.current = html;
          }}
          placeholder='Câu trả lời là...'
        />
      </div>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        <div className='space-y-2'>
          <Label>Ngôn ngữ</Label>
          <Select value={language} onValueChange={(v) => setLanguage(v as 'vi' | 'en')}>
            <SelectTrigger data-testid='faq-quick-language'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='vi'>Vietnamese</SelectItem>
              <SelectItem value='en'>English</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className='space-y-2'>
          <Label htmlFor='faq-quick-order'>Thứ tự</Label>
          <Input
            id='faq-quick-order'
            inputMode='numeric'
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value.replace(/[^\d-]/g, ''))}
          />
        </div>
        <div className='flex items-end gap-2 pb-2'>
          <Switch
            id='faq-quick-active'
            checked={isActive}
            onCheckedChange={setIsActive}
            data-testid='faq-quick-active'
          />
          <Label htmlFor='faq-quick-active'>Hoạt động</Label>
        </div>
      </div>
      <div className='flex items-center justify-between gap-3'>
        <p className='text-muted-foreground text-xs'>
          {postUrl
            ? `URL liên kết: ${postUrl} (tự gắn theo bài viết)`
            : 'Bài chưa có slug: câu hỏi vẫn được chọn cho bài; URL gắn sau ở trang Câu hỏi thường gặp.'}
        </p>
        <Button
          type='button'
          size='sm'
          onClick={save}
          disabled={mutation.isPending}
          data-testid='faq-quick-save'
        >
          {mutation.isPending ? 'Đang lưu…' : 'Lưu'}
        </Button>
      </div>
    </div>
  );
}
