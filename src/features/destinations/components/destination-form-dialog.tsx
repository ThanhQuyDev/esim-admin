'use client';
import { EntityNoticeFields } from '@/components/entity-notice-fields';

import { useState, useRef } from 'react';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { FormDialog } from '@/components/ui/form-dialog';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createDestinationMutation, updateDestinationMutation } from '../api/mutations';
import { uploadToCloudinary, getDestinations } from '../api/service';
import type { Destination, CreateDestinationPayload, UpdateDestinationPayload } from '../api/types';
import { toast } from 'sonner';
import { providerSalesStatusesQueryOptions } from '@/features/providers/api/queries';
import * as z from 'zod';
import {
  createDestinationSchema,
  updateDestinationSchema,
  type CreateDestinationFormValues,
  type UpdateDestinationFormValues
} from '../schemas/destination';

/** "eSIM Type" (vande-1411 #025). */
const ESIM_TYPE_OPTIONS = [
  { value: 'travel', label: 'Travel – eSIM du lịch' },
  { value: 'local', label: 'Local – eSIM nội địa' }
];

/**
 * The domestic suppliers of "Danh sách Nhà cung cấp", for a local destination
 * (vande-1411 #025).
 */
function useLocalProviderOptions() {
  const { data } = useQuery({
    ...providerSalesStatusesQueryOptions(),
    retry: false
  });
  return [
    { value: '', label: '— Chọn nhà cung cấp —' },
    ...(data?.data ?? [])
      // A supplier created by hand under any name counts too (vande-0612 #017).
      .filter((row) => row.provider.endsWith('-noidia') || (row.isManual && !row.isApi))
      .map((row) => ({
        value: row.provider,
        label: `${row.displayName || row.provider} (${row.provider})`
      }))
  ];
}

/** "Vị trí trên mobile": the home page shows five per tab on a phone. */
const MOBILE_HOME_RANK_OPTIONS = [
  { value: '', label: 'Không hiện trên mobile' },
  ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `Vị trí ${n}` }))
];

interface DestinationFormDialogProps {
  destination?: Destination;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A new one opened from the "eSIM nội địa" page starts as Local (vande-0612 #020). */
  defaultEsimType?: 'travel' | 'local';
}

export function DestinationFormDialog({
  destination,
  open,
  onOpenChange,
  defaultEsimType = 'travel'
}: DestinationFormDialogProps) {
  const isEdit = !!destination;

  if (isEdit) {
    return (
      <EditDestinationDialog
        key={destination.id}
        destination={destination}
        open={open}
        onOpenChange={onOpenChange}
      />
    );
  }

  return (
    <CreateDestinationDialog
      open={open}
      onOpenChange={onOpenChange}
      defaultEsimType={defaultEsimType}
    />
  );
}

/**
 * What the website shows for a destination with no photo of its own (vande
 * #074) — the same picture the storefront ships, so the admin sees it here.
 */
const DEFAULT_DESTINATION_IMAGE = '/images/destination-default.jpg';

function ImageUploadField({
  label,
  currentUrl,
  onFileSelect,
  file,
  fallbackUrl
}: {
  label: string;
  currentUrl?: string | null;
  onFileSelect: (file: File | null) => void;
  file: File | null;
  /** Shown, and said to be in use, while there is no picture of its own. */
  fallbackUrl?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = file ? URL.createObjectURL(file) : currentUrl;
  const showFallback = !previewUrl && Boolean(fallbackUrl);

  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>{label}</label>
      <div className='flex items-center gap-3'>
        {previewUrl && (
          <div className='relative h-16 w-20 overflow-hidden rounded-lg border-2 border-border/50 shadow-sm'>
            <img src={previewUrl} alt={label} className='h-full w-full object-cover' />
          </div>
        )}
        {showFallback && (
          <div
            className='relative h-16 w-20 overflow-hidden rounded-lg border-2 border-dashed border-border shadow-sm'
            data-testid='destination-default-preview'
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static preview */}
            <img src={fallbackUrl} alt='' className='h-full w-full object-cover opacity-80' />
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
      {showFallback && (
        <p className='text-muted-foreground text-xs'>
          Chưa có ảnh riêng — trang điểm đến trên web đang dùng ảnh mặc định này.
        </p>
      )}
      <input
        ref={inputRef}
        type='file'
        accept='image/*'
        className='hidden'
        onChange={(e) => {
          const selected = e.target.files?.[0] ?? null;
          onFileSelect(selected);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function useDestinationOptions() {
  const { data } = useQuery({
    queryKey: ['destinations', 'countries-for-select'],
    queryFn: () =>
      getDestinations({
        page: 1,
        limit: 1000,
        filters: JSON.stringify({ parentId: null })
      })
  });
  return (data?.data ?? []).map((d) => ({
    value: String(d.id),
    label: `${d.name} (${d.countryCode})`
  }));
}

function SearchableCountrySelect({
  value,
  onChange,
  options,
  placeholder = 'Chọn quốc gia...'
}: {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>Điểm đến cha</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type='button'
            variant='outline'
            role='combobox'
            aria-expanded={open}
            className='w-full justify-between font-normal'
          >
            {selected ? selected.label : placeholder}
            <Icons.chevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-full p-0' align='start'>
          <Command>
            <CommandInput placeholder='Tìm quốc gia...' />
            <CommandList>
              <CommandEmpty>Không tìm thấy quốc gia.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value='__none__'
                  onSelect={() => {
                    onChange('');
                    setOpen(false);
                  }}
                >
                  <Icons.check
                    className={cn('mr-2 h-4 w-4', !value ? 'opacity-100' : 'opacity-0')}
                  />
                  Không có
                </CommandItem>
                {options.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={opt.label}
                    onSelect={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                  >
                    <Icons.check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === opt.value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    {opt.label}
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

function CreateDestinationDialog({
  open,
  onOpenChange,
  defaultEsimType
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEsimType: 'travel' | 'local';
}) {
  const [flagFile, setFlagFile] = useState<File | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const parentOptions = useDestinationOptions();

  const createMutation = useMutation({
    ...createDestinationMutation,
    onSuccess: () => {
      toast.success('Tạo điểm đến thành công');
      onOpenChange(false);
      form.reset();
      setFlagFile(null);
      setAvatarFile(null);
    },
    onError: (error) => toast.error(error.message || 'Tạo điểm đến thất bại')
  });

  const form = useAppForm({
    defaultValues: {
      name: '',
      countryCode: '',
      slug: '',
      slugVi: '',
      parentId: '',
      keySearch: '',
      isPopular: false,
      mobileHomeRank: '',
      esimType: defaultEsimType as string,
      localProvider: '',
      isActive: true,
      title: '',
      titleVi: '',
      description: '',
      descriptionVi: '',
      notice: '',
      noticeVi: '',
      providers: ''
    } as CreateDestinationFormValues,
    validators: {
      onSubmit: createDestinationSchema
    },
    onSubmit: async ({ value }) => {
      setUploading(true);
      try {
        let flagUrl: string | undefined;
        let avatarUrl: string | undefined;

        if (flagFile) {
          flagUrl = await uploadToCloudinary(flagFile);
        }
        if (avatarFile) {
          avatarUrl = await uploadToCloudinary(avatarFile);
        }

        const payload: CreateDestinationPayload = {
          name: value.name,
          countryCode: value.countryCode,
          ...(value.slug && { slug: value.slug }),
          ...(value.slugVi && { slugVi: value.slugVi }),
          ...(value.parentId && { parentId: Number(value.parentId) }),
          ...(flagUrl && { flagUrl }),
          ...(avatarUrl && { avatarUrl }),
          ...(value.keySearch && { keySearch: value.keySearch }),
          isPopular: value.isPopular ?? false,
          mobileHomeRank: value.mobileHomeRank ? Number(value.mobileHomeRank) : null,
          esimType: value.esimType || 'travel',
          localProvider: value.esimType === 'local' ? value.localProvider || null : null,
          isActive: value.isActive ?? true,
          ...(value.title && { title: value.title }),
          ...(value.titleVi && { titleVi: value.titleVi }),
          ...(value.description && { description: value.description }),
          ...(value.descriptionVi && { descriptionVi: value.descriptionVi }),
          // "Ghi chú đầu trang" when creating too (vande-0612 #018).
          ...(value.notice && { notice: value.notice }),
          ...(value.noticeVi && { noticeVi: value.noticeVi }),
          // A Local destination's plans come from its supplier, not this list.
          ...(value.esimType !== 'local' && value.providers && { providers: value.providers })
        };

        // A refused save is reported by the mutation's own onError; only an
        // upload failure reaches the catch below (vande-0612 #021).
        await createMutation.mutateAsync(payload).catch(() => undefined);
      } catch {
        toast.error('Tải ảnh lên thất bại');
      } finally {
        setUploading(false);
      }
    }
  });

  const localProviderOptions = useLocalProviderOptions();
  const { FormTextField, FormSwitchField, FormTextareaField, FormSelectField } =
    useFormFields<CreateDestinationFormValues>();

  const isPending = createMutation.isPending || uploading;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={defaultEsimType === 'local' ? 'eSIM nội địa mới' : 'Điểm đến mới'}
      description={
        defaultEsimType === 'local'
          ? 'Trang sản phẩm cho một nhà mạng nội địa, gắn với nhà cung cấp đã tạo'
          : 'Tạo điểm đến du lịch mới trong hệ thống'
      }
      formId='destination-form-dialog'
      isLoading={isPending}
      submitLabel='Tạo mới'
      metaInfo={
        <>
          <Icons.dashboard className='h-4 w-4' />
          <span>Quản lý điểm đến</span>
        </>
      }
    >
      <form.AppForm>
        <form.Form id='destination-form-dialog' className='space-y-6'>
          {/* eSIM Type first, and only the field that type uses (vande-0612
              #018): Travel takes "Providers", Local its domestic supplier —
              a Local destination's plans come from that supplier alone, so
              "Providers" was typed for nothing. */}
          <form.Subscribe selector={(state) => state.values.esimType ?? 'travel'}>
            {(esimType) => (
              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                <FormSelectField name='esimType' label='eSIM Type' options={ESIM_TYPE_OPTIONS} />
                {esimType === 'local' ? (
                  <FormSelectField
                    name='localProvider'
                    label='Chọn nhà cung cấp eSIM nội địa'
                    options={localProviderOptions}
                  />
                ) : (
                  <FormTextField
                    name='providers'
                    label='Providers'
                    placeholder='Provider1, Provider2...'
                  />
                )}
              </div>
            )}
          </form.Subscribe>

          {/* Name and country code name the same thing, so they share a row —
              which frees the next row for the two slugs side by side (#033). */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormTextField
              name='name'
              label='Tên'
              required
              placeholder='Nhật Bản'
              validators={{
                onBlur: z.string().min(2, 'Tên phải có ít nhất 2 ký tự')
              }}
            />
            <FormTextField
              name='countryCode'
              label='Mã quốc gia'
              required
              placeholder='JP'
              validators={{
                onBlur: z.string().min(2, 'Phải có ít nhất 2 ký tự').max(10, 'Tối đa 10 ký tự')
              }}
            />
          </div>

          {/* The two slugs are what an editor compares against each other. */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormTextField name='slug' label='Slug (EN)' placeholder='japan' />
            <FormTextField name='slugVi' label='Slug (VI) — SEO' placeholder='nhat-ban' />
          </div>

          <SearchableCountrySelect
            value={form.getFieldValue('parentId') ?? ''}
            onChange={(val) => form.setFieldValue('parentId', val)}
            options={parentOptions}
          />

          <FormTextField
            name='keySearch'
            label='Từ khóa tìm kiếm'
            placeholder='japan nippon tokyo'
          />

          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <ImageUploadField label='Ảnh cờ' onFileSelect={setFlagFile} file={flagFile} />
            <ImageUploadField
              label='Ảnh đại diện'
              onFileSelect={setAvatarFile}
              file={avatarFile}
              fallbackUrl={DEFAULT_DESTINATION_IMAGE}
            />
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormSwitchField name='isPopular' label='Nổi bật' />
            <FormSwitchField name='isActive' label='Hoạt động' />
          </div>
          {/* The five a phone shows on the home page (vande-1411 #021). */}
          <FormSelectField
            name='mobileHomeRank'
            label='Vị trí trên mobile (trang chủ)'
            options={MOBILE_HOME_RANK_OPTIONS}
          />
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormTextField name='title' label='Tiêu đề (EN)' placeholder='Title in English' />
            <FormTextField name='titleVi' label='Tiêu đề (VI)' placeholder='Tiêu đề tiếng Việt' />
          </div>

          <FormTextareaField
            name='description'
            label='Mô tả (EN)'
            placeholder='Mô tả tiếng Anh...'
            description='Dùng được biến giá: ${fromPrice} (tự đổi sang USD ở bản tiếng Anh), ${fromPriceK} (giá rút gọn: 58K / $2.07),${fromPriceVnd}, ${fromPriceUsd}, ${planCount}, ${dataRange}, ${dayRange}, ${name}.'
          />

          <FormTextareaField
            name='descriptionVi'
            label='Mô tả (VI)'
            placeholder='Mô tả tiếng Việt...'
            description='Dùng được biến giá: ${fromPrice} (hiện tiền Việt ở bản tiếng Việt), ${fromPriceK} (giá rút gọn: 58K / $2.07),${fromPriceVnd}, ${fromPriceUsd}, ${planCount}, ${dataRange}, ${dayRange}, ${name}.'
          />

          <EntityNoticeFields
            noticeVi=''
            notice=''
            onChange={(field, html) => form.setFieldValue(field, html)}
          />
        </form.Form>
      </form.AppForm>
    </FormDialog>
  );
}

function EditDestinationDialog({
  destination,
  open,
  onOpenChange
}: {
  destination: Destination;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [flagFile, setFlagFile] = useState<File | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const parentOptions = useDestinationOptions();

  const updateMutation = useMutation({
    ...updateDestinationMutation,
    onSuccess: () => {
      toast.success('Cập nhật điểm đến thành công');
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message || 'Cập nhật điểm đến thất bại')
  });

  const form = useAppForm({
    defaultValues: {
      name: destination.name,
      countryCode: destination.countryCode,
      slug: destination.slug ?? '',
      slugVi: destination.slugVi ?? '',
      parentId: destination.parentId ? String(destination.parentId) : '',
      keySearch: destination.keySearch ?? '',
      isPopular: destination.isPopular,
      mobileHomeRank: destination.mobileHomeRank ? String(destination.mobileHomeRank) : '',
      esimType: destination.esimType || 'travel',
      localProvider: destination.localProvider ?? '',
      isActive: destination.isActive,
      title: destination.title ?? '',
      titleVi: destination.titleVi ?? '',
      description: destination.description ?? '',
      descriptionVi: destination.descriptionVi ?? '',
      notice: destination.notice ?? '',
      noticeVi: destination.noticeVi ?? '',
      providers: destination.providers ?? ''
    } as UpdateDestinationFormValues,
    validators: {
      onSubmit: updateDestinationSchema
    },
    onSubmit: async ({ value }) => {
      setUploading(true);
      try {
        let flagUrl: string | undefined;
        let avatarUrl: string | undefined;

        if (flagFile) {
          flagUrl = await uploadToCloudinary(flagFile);
        }
        if (avatarFile) {
          avatarUrl = await uploadToCloudinary(avatarFile);
        }

        const payload: UpdateDestinationPayload = {
          name: value.name,
          countryCode: value.countryCode,
          slug: value.slug || undefined,
          slugVi: value.slugVi || undefined,
          parentId: value.parentId ? Number(value.parentId) : null,
          ...(flagUrl && { flagUrl }),
          ...(avatarUrl && { avatarUrl }),
          keySearch: value.keySearch || undefined,
          isPopular: value.isPopular,
          // Always sent, so choosing "Không" takes it off the phone.
          mobileHomeRank: value.mobileHomeRank ? Number(value.mobileHomeRank) : null,
          esimType: value.esimType || 'travel',
          localProvider: value.esimType === 'local' ? value.localProvider || null : null,
          isActive: value.isActive,
          title: value.title || undefined,
          titleVi: value.titleVi || undefined,
          description: value.description || undefined,
          descriptionVi: value.descriptionVi || undefined,
          // Always sent, so emptying the editor clears the note (#078).
          notice: value.notice ?? '',
          noticeVi: value.noticeVi ?? '',
          providers: value.esimType === 'local' ? undefined : value.providers || undefined
        };

        // A refused save is reported by the mutation's own onError; only an
        // upload failure reaches the catch below (vande-0612 #021).
        await updateMutation
          .mutateAsync({
            id: destination.id,
            values: payload
          })
          .catch(() => undefined);
      } catch {
        toast.error('Tải ảnh lên thất bại');
      } finally {
        setUploading(false);
      }
    }
  });

  const localProviderOptions = useLocalProviderOptions();
  const { FormTextField, FormSwitchField, FormTextareaField, FormSelectField } =
    useFormFields<UpdateDestinationFormValues>();

  const isPending = updateMutation.isPending || uploading;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Chỉnh sửa điểm đến'
      description='Cập nhật thông tin điểm đến du lịch'
      formId='destination-form-dialog'
      isLoading={isPending}
      submitLabel='Cập nhật'
      metaInfo={
        <>
          <Icons.edit className='h-4 w-4' />
          <span>ID: {destination.id}</span>
        </>
      }
    >
      <form.AppForm>
        <form.Form id='destination-form-dialog' className='space-y-6'>
          {/* eSIM Type first, and only the field that type uses (vande-0612
              #018): Travel takes "Providers", Local its domestic supplier —
              a Local destination's plans come from that supplier alone, so
              "Providers" was typed for nothing. */}
          <form.Subscribe selector={(state) => state.values.esimType ?? 'travel'}>
            {(esimType) => (
              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                <FormSelectField name='esimType' label='eSIM Type' options={ESIM_TYPE_OPTIONS} />
                {esimType === 'local' ? (
                  <FormSelectField
                    name='localProvider'
                    label='Chọn nhà cung cấp eSIM nội địa'
                    options={localProviderOptions}
                  />
                ) : (
                  <FormTextField
                    name='providers'
                    label='Providers'
                    placeholder='Provider1, Provider2...'
                  />
                )}
              </div>
            )}
          </form.Subscribe>

          {/* Name and country code name the same thing, so they share a row —
              which frees the next row for the two slugs side by side (#033). */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormTextField
              name='name'
              label='Tên'
              required
              placeholder='Nhật Bản'
              validators={{
                onBlur: z.string().min(2, 'Tên phải có ít nhất 2 ký tự')
              }}
            />
            <FormTextField
              name='countryCode'
              label='Mã quốc gia'
              required
              placeholder='JP'
              validators={{
                onBlur: z.string().min(2, 'Phải có ít nhất 2 ký tự').max(10, 'Tối đa 10 ký tự')
              }}
            />
          </div>

          {/* The two slugs are what an editor compares against each other. */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormTextField name='slug' label='Slug (EN)' placeholder='japan' />
            <FormTextField name='slugVi' label='Slug (VI) — SEO' placeholder='nhat-ban' />
          </div>

          <SearchableCountrySelect
            value={form.getFieldValue('parentId') ?? ''}
            onChange={(val) => form.setFieldValue('parentId', val)}
            options={parentOptions}
          />

          <FormTextField
            name='keySearch'
            label='Từ khóa tìm kiếm'
            placeholder='japan nippon tokyo'
          />

          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <ImageUploadField
              label='Ảnh cờ'
              currentUrl={destination.flagUrl}
              onFileSelect={setFlagFile}
              file={flagFile}
            />
            <ImageUploadField
              label='Ảnh đại diện'
              currentUrl={destination.avatarUrl}
              onFileSelect={setAvatarFile}
              file={avatarFile}
              fallbackUrl={DEFAULT_DESTINATION_IMAGE}
            />
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormSwitchField name='isPopular' label='Nổi bật' />
            <FormSwitchField name='isActive' label='Hoạt động' />
          </div>
          {/* The five a phone shows on the home page (vande-1411 #021). */}
          <FormSelectField
            name='mobileHomeRank'
            label='Vị trí trên mobile (trang chủ)'
            options={MOBILE_HOME_RANK_OPTIONS}
          />
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <FormTextField name='title' label='Tiêu đề (EN)' placeholder='Title in English' />
            <FormTextField name='titleVi' label='Tiêu đề (VI)' placeholder='Tiêu đề tiếng Việt' />
          </div>

          <FormTextareaField
            name='description'
            label='Mô tả (EN)'
            placeholder='Mô tả tiếng Anh...'
            description='Dùng được biến giá: ${fromPrice} (tự đổi sang USD ở bản tiếng Anh), ${fromPriceK} (giá rút gọn: 58K / $2.07),${fromPriceVnd}, ${fromPriceUsd}, ${planCount}, ${dataRange}, ${dayRange}, ${name}.'
          />

          <FormTextareaField
            name='descriptionVi'
            label='Mô tả (VI)'
            placeholder='Mô tả tiếng Việt...'
            description='Dùng được biến giá: ${fromPrice} (hiện tiền Việt ở bản tiếng Việt), ${fromPriceK} (giá rút gọn: 58K / $2.07),${fromPriceVnd}, ${fromPriceUsd}, ${planCount}, ${dataRange}, ${dayRange}, ${name}.'
          />

          <EntityNoticeFields
            noticeVi={destination.noticeVi ?? ''}
            notice={destination.notice ?? ''}
            onChange={(field, html) => form.setFieldValue(field, html)}
          />
        </form.Form>
      </form.AppForm>
    </FormDialog>
  );
}

export function DestinationFormDialogTrigger({
  esimType = 'travel'
}: {
  esimType?: 'travel' | 'local';
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} size='sm'>
        <Icons.add className='mr-2 h-4 w-4' />{' '}
        {esimType === 'local' ? 'Thêm eSIM nội địa' : 'Thêm điểm đến'}
      </Button>
      <DestinationFormDialog open={open} onOpenChange={setOpen} defaultEsimType={esimType} />
    </>
  );
}
