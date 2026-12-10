'use client';

import { useCallback, useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppForm, useFormFields, FormErrors } from '@/components/ui/tanstack-form';
import { BlogCategoryFields } from './blog-category-fields';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createBlogMutation, updateBlogMutation } from '../api/mutations';
import { uploadToCloudinary } from '../api/service';
import type { Blog, CreateBlogPayload, UpdateBlogPayload } from '../api/types';
import { toast } from 'sonner';
import * as z from 'zod';
import { blogSchema, type BlogFormValues } from '../schemas/blog';
import { TiptapEditor } from '@/components/tiptap-editor';
import { Card, CardContent } from '@/components/ui/card';
import { miniTagsQueryOptions } from '@/features/mini-tags/api/queries';
import { faqsQueryOptions } from '@/features/faqs/api/queries';
import { seoConfigByUrlQueryOptions } from '@/features/seo-configs/api/queries';
import { authMeQueryOptions } from '@/features/auth/api/queries';
import { ROLE_ADMIN } from '@/config/role-access';
import { blogAuthorProfilesQueryOptions } from '../api/queries';
import type { Faq } from '@/features/faqs/api/types';
import { FaqQuickCreate } from '@/features/faqs/components/faq-quick-create';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import type { MiniTag } from '@/features/mini-tags/api/types';

function FaqSelector({
  faqs,
  selectedIds,
  onChange
}: {
  faqs: Faq[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState('');

  const filtered = faqs.filter(
    (faq) => !search.trim() || faq.question.toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((i) => i !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className='space-y-2'>
      <Label>Chọn câu hỏi FAQ</Label>
      <Input
        placeholder='Tìm câu hỏi FAQ...'
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className='h-8'
      />
      <div className='max-h-60 space-y-1 overflow-y-auto rounded-md border p-3'>
        {filtered.map((faq) => {
          const faqIdStr = String(faq.id);
          const selected = selectedIds.includes(faqIdStr);
          return (
            <label
              key={faq.id}
              className='flex cursor-pointer items-center gap-2 rounded p-1.5 hover:bg-muted'
            >
              <input
                type='checkbox'
                checked={selected}
                onChange={() => toggle(faqIdStr)}
                className='h-4 w-4 rounded border-gray-300'
              />
              <span className='text-sm'>{faq.question}</span>
            </label>
          );
        })}
        {filtered.length === 0 && (
          <p className='text-muted-foreground text-sm'>
            {faqs.length === 0 ? 'Chưa có câu hỏi FAQ nào.' : 'Không tìm thấy FAQ phù hợp.'}
          </p>
        )}
      </div>
      {selectedIds.length > 0 && (
        <p className='text-muted-foreground text-xs'>{selectedIds.length} FAQ đã chọn</p>
      )}
    </div>
  );
}

const LANG_OPTIONS = [
  { value: 'vi', label: 'Vietnamese' },
  { value: 'en', label: 'English' }
];

function ImageUploadField({
  label,
  currentUrl,
  onFileSelect,
  file
}: {
  label: string;
  currentUrl?: string | null;
  onFileSelect: (f: File | null) => void;
  file: File | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = file ? URL.createObjectURL(file) : currentUrl;
  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>{label}</label>
      <div className='flex items-center gap-3'>
        {previewUrl && (
          <div className='relative h-20 w-32 overflow-hidden rounded-lg border-2 border-border/50 shadow-sm'>
            <img src={previewUrl} alt={label} className='h-full w-full object-cover' />
          </div>
        )}
        <Button type='button' variant='outline' size='sm' onClick={() => inputRef.current?.click()}>
          <Icons.upload className='mr-2 h-4 w-4' />
          {previewUrl ? 'Thay đổi' : 'Tải lên'}
        </Button>
        {file && (
          <Button type='button' variant='ghost' size='sm' onClick={() => onFileSelect(null)}>
            <Icons.close className='h-4 w-4' />
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type='file'
        accept='image/*'
        className='hidden'
        onChange={(e) => {
          onFileSelect(e.target.files?.[0] ?? null);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function MiniTagSelector({
  miniTags,
  value,
  selectedTitle,
  onChange
}: {
  miniTags: MiniTag[];
  value: string;
  selectedTitle?: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className='space-y-2'>
      <Label>Mini Tag</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant='outline'
            role='combobox'
            aria-expanded={open}
            className='w-full justify-between'
          >
            {selectedTitle || 'Chọn mini tag...'}
            <Icons.chevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-full p-0' align='start'>
          <Command>
            <CommandInput placeholder='Tìm mini tag...' />
            <CommandList>
              <CommandEmpty>Không tìm thấy.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  onSelect={() => {
                    onChange('');
                    setOpen(false);
                  }}
                >
                  <Icons.check
                    className={cn('mr-2 h-4 w-4', !value ? 'opacity-100' : 'opacity-0')}
                  />
                  Không chọn
                </CommandItem>
                {miniTags.map((tag) => (
                  <CommandItem
                    key={tag.id}
                    onSelect={() => {
                      onChange(String(tag.id));
                      setOpen(false);
                    }}
                  >
                    <Icons.check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === String(tag.id) ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    {tag.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

interface BlogFormPageProps {
  blog?: Blog;
}

/** The post's page on the storefront: /blog/<slug>, /en/blog/<slug> (vande-0612 #040). */
function postPageUrl(language: string | undefined, slug: string): string {
  const clean = slug.replace(/^\/+|\/+$/g, '');
  if (!clean) return '';
  return `${language === 'en' ? '/en' : ''}/blog/${clean}`;
}

/** "Du lịch Nhật Bản" → "du-lich-nhat-ban", for a post saved with no slug. */
function slugFromTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function BlogFormPage({ blog }: BlogFormPageProps) {
  const router = useRouter();
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const contentRef = useRef(blog?.content ?? '');
  const isEdit = !!blog;

  const goBackToListing = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/dashboard/blogs');
    }
  };

  const createMut = useMutation({
    ...createBlogMutation,
    onSuccess: () => {
      toast.success('Tạo bài viết thành công');
      goBackToListing();
    },
    onError: (e) => toast.error(e.message || 'Tạo bài viết thất bại')
  });

  const updateMut = useMutation({
    ...updateBlogMutation,
    onSuccess: () => {
      toast.success('Cập nhật bài viết thành công');
      goBackToListing();
    },
    onError: (e) => toast.error(e.message || 'Cập nhật bài viết thất bại')
  });

  const { data: miniTagsData } = useQuery(miniTagsQueryOptions({ page: 1, limit: 100 }));
  const miniTags = miniTagsData?.data ?? [];

  const { data: faqsData } = useQuery(faqsQueryOptions({ page: 1, limit: 100 }));
  const faqs: Faq[] = faqsData?.data ?? [];

  // An admin credits the post to any author; an author is always credited
  // themselves, so they only see the name (#011).
  const { data: me } = useQuery(authMeQueryOptions);
  const isAdmin = me?.role?.id === ROLE_ADMIN;
  const { data: authorProfiles = [] } = useQuery({
    ...blogAuthorProfilesQueryOptions(),
    enabled: isAdmin
  });
  const authorOptions = authorProfiles.map((profile) => ({
    value: String(profile.id),
    label: profile.name
  }));
  const initialAuthorProfileId = blog?.authorProfile?.id ?? blog?.authorProfileId ?? null;

  // Fetch existing SEO config by URL when editing.
  // SEO config URLs follow the landing-page locale convention: Vietnamese
  // (default locale) has no prefix, English is prefixed with `/en`.
  const seoUrlForLookup = blog?.slug
    ? `${blog.language === 'en' ? '/en' : ''}/blog/${blog.slug.replace(/^\/+|\/+$/g, '')}`
    : '';
  const { data: existingSeo } = useQuery(seoConfigByUrlQueryOptions(seoUrlForLookup));

  // Derive ids from nested objects (API returns miniTag/plans/faqs nested)
  const initialMiniTagId = blog?.miniTag?.id ?? blog?.miniTagId ?? '';
  /**
   * Related plans are addressed by a provider-sourced code now (#047): a plan
   * slug or the supplier's package code. Numeric plan ids are reassigned by a
   * full catalogue re-import, which silently emptied this field on older
   * articles.
   *
   * `planCodes` is the stored value; an article saved before this existed falls
   * back to the slugs of the plans it is still linked to, so opening it and
   * saving migrates it.
   */
  const initialPlanCodes = blog?.planCodes?.length
    ? blog.planCodes
    : (blog?.plans ?? [])
        .map((plan) => (typeof plan.slug === 'string' ? plan.slug : ''))
        .filter(Boolean);
  const initialFaqIds = blog?.faqs?.length
    ? blog.faqs.map((f) => String(f.id))
    : (blog?.faqIds ?? []);
  const initialFaqEnabled = blog?.faqEnabled ?? (blog?.faqs?.length ?? 0) > 0;

  const form = useAppForm({
    defaultValues: {
      title: blog?.title ?? '',
      content: blog?.content ?? '',
      language: (blog?.language as 'vi' | 'en') ?? 'en',
      slug: blog?.slug ?? '',
      category: blog?.category ?? '',
      parent: blog?.parent ?? '',
      excerpt: blog?.excerpt ?? '',
      isPublished: blog?.isPublished ?? false,
      isPopular: blog?.isPopular ?? false,
      miniTagId: initialMiniTagId ? String(initialMiniTagId) : '',
      planCodesText: initialPlanCodes.length ? initialPlanCodes.join(', ') : '',
      timeRead: blog?.timeRead ?? undefined,
      seoTitle: blog?.seoTitle ?? '',
      seoDescription: blog?.seoDescription ?? '',
      seoKeywords: blog?.seoKeywords ?? '',
      faqEnabled: initialFaqEnabled,
      faqIds: initialFaqIds,
      authorProfileId: initialAuthorProfileId ? String(initialAuthorProfileId) : ''
    } as BlogFormValues,
    validators: { onSubmit: blogSchema },
    onSubmitInvalid: ({ formApi }) => {
      const fieldErrors = formApi.state.fieldMeta;
      const firstError = Object.entries(fieldErrors).find(
        ([, meta]) => meta && meta.errors && meta.errors.length > 0
      );
      if (firstError) {
        const [field, meta] = firstError;
        const msg = meta?.errors?.[0]?.message || 'Vui lòng kiểm tra lại form';
        toast.error(`${field}: ${msg}`);
      } else {
        toast.error('Vui lòng kiểm tra lại form');
      }
    },
    onSubmit: async ({ value }) => {
      if (isAdmin && !isEdit && !value.authorProfileId) {
        toast.error('Vui lòng chọn tác giả cho bài viết');
        return;
      }
      // Only an admin's pick is sent; an empty pick on edit keeps the credit.
      const authorProfileId =
        isAdmin && value.authorProfileId ? Number(value.authorProfileId) : undefined;

      setUploading(true);
      try {
        // Upload failures are reported here; a failed save is already toasted
        // with the backend's reason by the mutation's onError. This used to
        // catch both and say "Tải ảnh lên thất bại" for every failure (#020).
        let coverImage: string | undefined;
        if (coverFile) {
          try {
            coverImage = await uploadToCloudinary(coverFile);
          } catch {
            toast.error('Tải ảnh lên thất bại');
            return;
          }
        }

        const planCodes = value.planCodesText
          ? value.planCodesText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

        if (isEdit) {
          const payload: UpdateBlogPayload = {
            title: value.title,
            content: contentRef.current || value.content || '',
            language: value.language,
            ...(authorProfileId && { authorProfileId }),
            slug: value.slug || undefined,
            category: value.category || undefined,
            parent: value.parent || undefined,
            excerpt: value.excerpt || undefined,
            ...(coverImage && { coverImage }),
            isPublished: value.isPublished,
            isPopular: value.isPopular ?? false,
            miniTagId: value.miniTagId || undefined,
            planCodes,
            timeRead: value.timeRead || undefined,
            seoTitle: value.seoTitle || undefined,
            seoDescription: value.seoDescription || undefined,
            seoKeywords: value.seoKeywords || undefined,
            faqEnabled: value.faqEnabled ?? false,
            faqIds: value.faqEnabled ? (value.faqIds ?? []) : []
          };
          // The blog API writes the SEO table itself (vande #040): the SEO API
          // is admin-only, so an author's post never got its SEO row.
          await updateMut.mutateAsync({ id: blog.id, values: payload });
        } else {
          const payload: CreateBlogPayload = {
            title: value.title,
            content: contentRef.current || value.content || '',
            language: value.language,
            ...(authorProfileId && { authorProfileId }),
            // The API needs a slug; an empty box used to fail with "slug must
            // be a string" (vande #040), so it is made from the title.
            slug: value.slug || slugFromTitle(value.title),
            ...(value.category && { category: value.category }),
            ...(value.parent && { parent: value.parent }),
            ...(value.excerpt && { excerpt: value.excerpt }),
            ...(coverImage && { coverImage }),
            isPublished: value.isPublished ?? false,
            miniTagId: value.miniTagId || undefined,
            planCodes,
            timeRead: value.timeRead || undefined,
            seoTitle: value.seoTitle || undefined,
            seoDescription: value.seoDescription || undefined,
            seoKeywords: value.seoKeywords || undefined,
            faqEnabled: value.faqEnabled ?? false,
            faqIds: value.faqEnabled ? (value.faqIds ?? []) : []
          };
          await createMut.mutateAsync(payload);
        }
      } catch {
        // Already toasted by the mutation's onError.
      } finally {
        setUploading(false);
      }
    }
  });

  // Sync SEO fields into form when existing SEO config is loaded (edit mode)
  useEffect(() => {
    if (!existingSeo) return;
    if (!form.getFieldValue('seoTitle'))
      form.setFieldValue('seoTitle', existingSeo.metaTitle ?? '');
    if (!form.getFieldValue('seoDescription'))
      form.setFieldValue('seoDescription', existingSeo.metaDescription ?? '');
    if (!form.getFieldValue('seoKeywords'))
      form.setFieldValue('seoKeywords', existingSeo.metaKeywords ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingSeo?.id]);

  const { FormTextField, FormSelectField, FormSwitchField, FormTextareaField } =
    useFormFields<BlogFormValues>();
  const setCategory = useCallback((value: string) => form.setFieldValue('category', value), [form]);
  const setParent = useCallback((value: string) => form.setFieldValue('parent', value), [form]);
  const isPending = createMut.isPending || updateMut.isPending || uploading;

  return (
    <div className='mx-auto w-full max-w-5xl space-y-6'>
      <form.AppForm>
        <form.Form id='blog-page-form' className='space-y-6'>
          <FormErrors />
          {/* Meta fields */}
          <Card>
            <CardContent className='space-y-4 pt-6'>
              <FormTextField
                name='title'
                label='Tiêu đề'
                required
                placeholder='Tiêu đề bài viết'
                validators={{ onBlur: z.string().min(2) }}
              />
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                {isAdmin ? (
                  <FormSelectField
                    name='authorProfileId'
                    label='Tác giả'
                    required={!isEdit}
                    placeholder={isEdit && !initialAuthorProfileId ? blog?.author : 'Chọn tác giả'}
                    options={authorOptions}
                  />
                ) : (
                  <div className='bg-muted/40 rounded-md border px-3 py-2 text-sm'>
                    Tác giả:{' '}
                    {blog?.authorProfile?.name ?? blog?.author ?? 'Tài khoản đang đăng nhập'}
                  </div>
                )}
                <FormSelectField name='language' label='Ngôn ngữ' required options={LANG_OPTIONS} />
              </div>
              <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
                <FormTextField name='slug' label='Slug' placeholder='duong-dan-bai-viet' />
                {/* Picked from the categories made in advance (vande #076). */}
                <form.Subscribe
                  selector={(state) =>
                    [state.values.language, state.values.category, state.values.parent] as const
                  }
                >
                  {([language, category, parent]) => (
                    <BlogCategoryFields
                      language={language}
                      category={category ?? ''}
                      parent={parent ?? ''}
                      onCategoryChange={setCategory}
                      onParentChange={setParent}
                    />
                  )}
                </form.Subscribe>
              </div>
              <form.AppField name='timeRead'>
                {(field) => (
                  <div className='space-y-2'>
                    <Label>Thời gian đọc (phút)</Label>
                    <Input
                      type='number'
                      min={1}
                      value={field.state.value ?? ''}
                      onChange={(e) =>
                        field.handleChange(e.target.value ? Number(e.target.value) : undefined)
                      }
                      placeholder='VD: 5'
                    />
                  </div>
                )}
              </form.AppField>
              <ImageUploadField
                label='Ảnh bìa'
                currentUrl={blog?.coverImage}
                onFileSelect={setCoverFile}
                file={coverFile}
              />
              <FormTextareaField name='excerpt' label='Tóm tắt' placeholder='Mô tả ngắn...' />

              {/* Mini Tag selector */}
              <form.AppField name='miniTagId'>
                {(field) => {
                  const selectedTag = miniTags.find((t) => String(t.id) === field.state.value);
                  return (
                    <MiniTagSelector
                      miniTags={miniTags}
                      value={field.state.value ?? ''}
                      selectedTitle={selectedTag?.title}
                      onChange={(val) => field.handleChange(val)}
                    />
                  );
                }}
              </form.AppField>

              {/* Related plans, by supplier code rather than by database id (#047) */}
              <FormTextField
                name='planCodesText'
                label='Mã gói nhà cung cấp (liên quan)'
                placeholder='VD: ID_1_7, jp-5gb-30days-fixed'
                description='Mã gói của nhà cung cấp hoặc slug gói, cách nhau bằng dấu phẩy. Không dùng ID gói: ID đổi mỗi lần nạp lại dữ liệu API nên bài viết cũ sẽ mất thông tin gói.'
              />
              {/* What those codes currently resolve to, so the editor can confirm
                  the article is still linked to the right packages. */}
              {(blog?.plans?.length ?? 0) > 0 && (
                <p className='text-muted-foreground text-xs'>
                  Đang liên kết:{' '}
                  {(blog?.plans ?? [])
                    .map((plan) => (typeof plan.name === 'string' ? plan.name : `#${plan.id}`))
                    .join(' · ')}
                </p>
              )}

              <FormSwitchField name='isPublished' label='Xuất bản' />
              <FormSwitchField name='isPopular' label='Nổi bật' />
            </CardContent>
          </Card>

          {/* SEO fields */}
          <Card>
            <CardContent className='space-y-4 pt-6'>
              <label className='text-sm font-semibold'>Cấu hình SEO</label>
              <FormTextField
                name='seoTitle'
                label='SEO Title'
                placeholder='Tiêu đề SEO (hiển thị trên Google)'
              />
              <FormTextareaField
                name='seoDescription'
                label='SEO Description'
                placeholder='Mô tả SEO (hiển thị trên Google)'
              />
              <FormTextField
                name='seoKeywords'
                label='SEO Keywords'
                placeholder='Từ khóa SEO, cách nhau bằng dấu phẩy'
              />
            </CardContent>
          </Card>

          {/* FAQ toggle */}
          <Card>
            <CardContent className='space-y-4 pt-6'>
              <form.AppField name='faqEnabled'>
                {(field) => (
                  <div className='flex items-center justify-between'>
                    <Label>Bật FAQ cho bài viết</Label>
                    <button
                      type='button'
                      role='switch'
                      aria-checked={field.state.value ?? false}
                      onClick={() => field.handleChange(!field.state.value)}
                      className={cn(
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                        field.state.value ? 'bg-primary' : 'bg-input'
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform',
                          field.state.value ? 'translate-x-5' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>
                )}
              </form.AppField>

              <form.AppField name='faqEnabled'>
                {(enabledField) =>
                  enabledField.state.value ? (
                    <form.AppField name='faqIds'>
                      {(faqIdsField) => (
                        <div className='space-y-4'>
                          <FaqSelector
                            faqs={faqs}
                            selectedIds={faqIdsField.state.value ?? []}
                            onChange={(next) => faqIdsField.handleChange(next)}
                          />
                          {/* Write a new question right here (vande-0612 #040). */}
                          <form.Subscribe
                            selector={(state) =>
                              [
                                state.values.language,
                                state.values.slug,
                                state.values.title
                              ] as const
                            }
                          >
                            {([language, slug, title]) => (
                              <FaqQuickCreate
                                postUrl={postPageUrl(language, slug || slugFromTitle(title ?? ''))}
                                defaultLanguage={language === 'vi' ? 'vi' : 'en'}
                                onCreated={(id) => {
                                  const current = faqIdsField.state.value ?? [];
                                  if (!current.includes(id))
                                    faqIdsField.handleChange([...current, id]);
                                }}
                              />
                            )}
                          </form.Subscribe>
                        </div>
                      )}
                    </form.AppField>
                  ) : null
                }
              </form.AppField>
            </CardContent>
          </Card>

          {/* Content editor - full width */}
          <Card>
            <CardContent className='pt-6'>
              <div className='space-y-2'>
                <label className='text-sm font-medium'>Nội dung *</label>
                <TiptapEditor
                  content={contentRef.current}
                  onChange={(html) => {
                    contentRef.current = html;
                  }}
                  placeholder='Viết nội dung bài viết...'
                  onImageUpload={uploadToCloudinary}
                />
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className='flex items-center justify-end gap-3'>
            <Button type='button' variant='outline' onClick={goBackToListing}>
              Hủy
            </Button>
            <Button type='submit' form='blog-page-form' isLoading={isPending}>
              <Icons.check className='mr-2 h-4 w-4' />
              {isEdit ? 'Cập nhật' : 'Tạo mới'}
            </Button>
          </div>
        </form.Form>
      </form.AppForm>
    </div>
  );
}
