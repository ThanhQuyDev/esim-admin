'use client';
import { EntityNoticeFields } from '@/components/entity-notice-fields';

import { useState, useRef } from 'react';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createRegionMutation, updateRegionMutation } from '../api/mutations';
import { regionQueryOptions } from '../api/queries';
import { uploadToCloudinary } from '../api/service';
import type { Region, CreateRegionPayload, UpdateRegionPayload } from '../api/types';
import { toast } from 'sonner';
import * as z from 'zod';
import {
  createRegionSchema,
  updateRegionSchema,
  type CreateRegionFormValues,
  type UpdateRegionFormValues
} from '../schemas/region';
import { FormDialog } from '@/components/ui/form-dialog';
import { DestinationSelector } from './destination-selector';
import { ParentRegionSelect } from './parent-region-select';

/** "eSIM Type" (vande-1411 #025). */
const ESIM_TYPE_OPTIONS = [
  { value: 'travel', label: 'Travel – eSIM du lịch' },
  { value: 'local', label: 'Local – eSIM nội địa' }
];

/** "Vị trí trên mobile": the home page shows five per tab on a phone. */
const MOBILE_HOME_RANK_OPTIONS = [
  { value: '', label: 'Không hiện trên mobile' },
  ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `Vị trí ${n}` }))
];

interface RegionFormDialogProps {
  region?: Region;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RegionFormDialog({ region, open, onOpenChange }: RegionFormDialogProps) {
  if (region) {
    return <EditDialog key={region.id} region={region} open={open} onOpenChange={onOpenChange} />;
  }
  return <CreateDialog open={open} onOpenChange={onOpenChange} />;
}

function ImageUploadField({
  label,
  currentUrl,
  onFileSelect,
  file
}: {
  label: string;
  currentUrl?: string | null;
  onFileSelect: (file: File | null) => void;
  file: File | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = file ? URL.createObjectURL(file) : currentUrl;

  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>{label}</label>
      <div className='flex items-center gap-3'>
        {previewUrl && (
          <img
            src={previewUrl}
            alt={label}
            className='h-10 w-10 rounded-full border object-cover'
          />
        )}
        <Button type='button' variant='outline' size='sm' onClick={() => inputRef.current?.click()}>
          <Icons.upload className='mr-2 h-4 w-4' />
          {previewUrl ? 'Change' : 'Upload'}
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
          const selected = e.target.files?.[0] ?? null;
          onFileSelect(selected);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function CreateDialog({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedDestinationIds, setSelectedDestinationIds] = useState<number[]>([]);
  const [parentId, setParentId] = useState<number | null>(null);
  const [isParent, setIsParent] = useState(false);

  const createMutation = useMutation({
    ...createRegionMutation,
    onSuccess: () => {
      toast.success('Tạo khu vực thành công');
      onOpenChange(false);
      form.reset();
      setAvatarFile(null);
      setIconFile(null);
      setSelectedDestinationIds([]);
      setParentId(null);
    },
    onError: (error) => toast.error(error.message || 'Tạo khu vực thất bại')
  });

  const form = useAppForm({
    defaultValues: {
      name: '',
      slug: '',
      slugVi: '',
      isPopular: false,
      mobileHomeRank: '',
      esimType: 'travel',
      isActive: true,
      title: '',
      titleVi: '',
      description: '',
      descriptionVi: '',
      notice: '',
      noticeVi: '',
      providers: '',
      destinationIds: []
    } as CreateRegionFormValues,
    validators: {
      onSubmit: createRegionSchema
    },
    onSubmit: async ({ value }) => {
      setUploading(true);
      try {
        let avatarUrl: string | undefined;
        let iconUrl: string | undefined;

        if (avatarFile) {
          avatarUrl = await uploadToCloudinary(avatarFile);
        }
        if (iconFile) {
          iconUrl = await uploadToCloudinary(iconFile);
        }

        const payload: CreateRegionPayload = {
          name: value.name,
          ...(value.slug && { slug: value.slug }),
          ...(value.slugVi && { slugVi: value.slugVi }),
          ...(avatarUrl && { avatarUrl }),
          ...(iconUrl && { iconUrl }),
          isPopular: value.isPopular ?? false,
          mobileHomeRank: value.mobileHomeRank ? Number(value.mobileHomeRank) : null,
          esimType: value.esimType || 'travel',
          isActive: value.isActive ?? true,
          ...(value.title && { title: value.title }),
          ...(value.titleVi && { titleVi: value.titleVi }),
          ...(value.description && { description: value.description }),
          ...(value.descriptionVi && { descriptionVi: value.descriptionVi }),
          // "Ghi chú đầu trang" when creating, as when editing (vande-0612 #021).
          ...(value.notice && { notice: value.notice }),
          ...(value.noticeVi && { noticeVi: value.noticeVi }),
          ...(value.providers && { providers: value.providers }),
          isParent,
          ...(parentId && !isParent && { parentId }),
          ...(selectedDestinationIds.length > 0 && {
            destinationIds: selectedDestinationIds
          })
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

  const { FormTextField, FormSwitchField, FormTextareaField, FormSelectField } =
    useFormFields<CreateRegionFormValues>();

  const isPending = createMutation.isPending || uploading;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Khu vực mới'
      description='Điền thông tin để tạo khu vực mới.'
      formId='region-form-dialog'
      isLoading={isPending}
      submitLabel='Tạo mới'
      metaInfo={
        <div className='flex items-center gap-2 text-xs text-muted-foreground'>
          <Icons.dashboard className='h-3.5 w-3.5' />
          <span>Quản lý khu vực</span>
        </div>
      }
    >
      <form.AppForm>
        <form.Form id='region-form-dialog' className='space-y-5'>
          {/* "Khu vực cha" beside the name (vande #035). */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <FormTextField
              name='name'
              label='Tên'
              required
              placeholder='Liên minh Châu Âu'
              validators={{
                onBlur: z.string().min(2, 'Tên phải có ít nhất 2 ký tự')
              }}
            />
            <ParentRegionSelect
              isParent={isParent}
              onIsParentChange={setIsParent}
              value={parentId}
              onChange={setParentId}
            />
          </div>

          {/* The two slugs are what an editor compares against each other (#035). */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <FormTextField name='slug' label='Slug (EN)' placeholder='europe' />
            <FormTextField name='slugVi' label='Slug (VI) — SEO' placeholder='chau-au' />
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            {/* Icon first, as on a country (vande-1411 #029). */}
            <ImageUploadField label='Icon' onFileSelect={setIconFile} file={iconFile} />
            <ImageUploadField label='Ảnh đại diện' onFileSelect={setAvatarFile} file={avatarFile} />
          </div>

          <div className='grid grid-cols-2 gap-4'>
            <FormSwitchField name='isPopular' label='Nổi bật' />
            <FormSwitchField name='isActive' label='Hoạt động' />
          </div>
          {/* The five a phone shows on the home page (vande-1411 #021). */}
          <FormSelectField
            name='mobileHomeRank'
            label='Vị trí trên mobile (trang chủ)'
            options={MOBILE_HOME_RANK_OPTIONS}
          />
          {/* vande-1411 #025 */}
          <FormSelectField name='esimType' label='eSIM Type' options={ESIM_TYPE_OPTIONS} />

          <FormTextField name='providers' label='Providers' placeholder='Provider1, Provider2...' />

          <DestinationSelector
            selectedIds={selectedDestinationIds}
            onChange={setSelectedDestinationIds}
          />

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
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

function EditDialog({
  region,
  open,
  onOpenChange
}: {
  region: Region;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  // Fetch full region detail to get destinations (list endpoint may not include them)
  const { data: regionDetail, isLoading } = useQuery({
    ...regionQueryOptions(region.id),
    enabled: open
  });

  if (isLoading || !regionDetail) {
    return (
      <FormDialog
        open={open}
        onOpenChange={onOpenChange}
        title='Chỉnh sửa khu vực'
        description='Đang tải dữ liệu...'
        formId='region-form-dialog-loading'
        isLoading={true}
        submitLabel='Cập nhật'
      >
        <div className='flex items-center justify-center py-10'>
          <Icons.spinner className='h-6 w-6 animate-spin text-muted-foreground' />
        </div>
      </FormDialog>
    );
  }

  return (
    <EditDialogForm
      key={regionDetail.id}
      region={regionDetail}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}

function EditDialogForm({
  region,
  open,
  onOpenChange
}: {
  region: Region;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedDestinationIds, setSelectedDestinationIds] = useState<number[]>(
    region.destinations?.map((d) => d.id) ?? []
  );
  const [parentId, setParentId] = useState<number | null>(region.parentId ?? null);
  const [isParent, setIsParent] = useState(!!region.isParent);

  const updateMutation = useMutation({
    ...updateRegionMutation,
    onSuccess: () => {
      toast.success('Cập nhật khu vực thành công');
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message || 'Cập nhật khu vực thất bại')
  });

  const form = useAppForm({
    defaultValues: {
      name: region.name,
      slug: region.slug ?? '',
      slugVi: region.slugVi ?? '',
      isPopular: region.isPopular,
      mobileHomeRank: region.mobileHomeRank ? String(region.mobileHomeRank) : '',
      esimType: region.esimType || 'travel',
      isActive: region.isActive,
      title: region.title ?? '',
      titleVi: region.titleVi ?? '',
      description: region.description ?? '',
      descriptionVi: region.descriptionVi ?? '',
      notice: region.notice ?? '',
      noticeVi: region.noticeVi ?? '',
      providers: region.providers ?? '',
      destinationIds: region.destinations?.map((d) => d.id) ?? []
    } as UpdateRegionFormValues,
    validators: {
      onSubmit: updateRegionSchema
    },
    onSubmit: async ({ value }) => {
      setUploading(true);
      try {
        let avatarUrl: string | undefined;
        let iconUrl: string | undefined;

        if (avatarFile) {
          avatarUrl = await uploadToCloudinary(avatarFile);
        }
        if (iconFile) {
          iconUrl = await uploadToCloudinary(iconFile);
        }

        const payload: UpdateRegionPayload = {
          name: value.name,
          slug: value.slug || undefined,
          slugVi: value.slugVi || null,
          ...(avatarUrl && { avatarUrl }),
          ...(iconUrl && { iconUrl }),
          isPopular: value.isPopular,
          // Always sent, so choosing "Không" takes it off the phone.
          mobileHomeRank: value.mobileHomeRank ? Number(value.mobileHomeRank) : null,
          esimType: value.esimType || 'travel',
          isActive: value.isActive,
          title: value.title || null,
          titleVi: value.titleVi || null,
          description: value.description || null,
          descriptionVi: value.descriptionVi || null,
          // Always sent, so emptying the editor clears the note (#078).
          notice: value.notice ?? '',
          noticeVi: value.noticeVi ?? '',
          providers: value.providers || null,
          // Always sent, so "Không có" takes the region off its parent (#035).
          parentId: isParent ? null : parentId,
          isParent,
          destinationIds: selectedDestinationIds
        };

        // A refused save is reported by the mutation's own onError; only an
        // upload failure reaches the catch below (vande-0612 #021).
        await updateMutation
          .mutateAsync({
            id: region.id,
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

  const { FormTextField, FormSwitchField, FormTextareaField, FormSelectField } =
    useFormFields<UpdateRegionFormValues>();

  const isPending = updateMutation.isPending || uploading;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Chỉnh sửa khu vực'
      description='Cập nhật thông tin khu vực bên dưới.'
      formId='region-form-dialog'
      isLoading={isPending}
      submitLabel='Cập nhật'
      metaInfo={
        <div className='flex items-center gap-2 text-xs text-muted-foreground'>
          <Icons.dashboard className='h-3.5 w-3.5' />
          <span>ID: {region.id}</span>
        </div>
      }
    >
      <form.AppForm>
        <form.Form id='region-form-dialog' className='space-y-5'>
          {/* "Khu vực cha" beside the name (vande #035). */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <FormTextField
              name='name'
              label='Tên'
              required
              placeholder='Liên minh Châu Âu'
              validators={{
                onBlur: z.string().min(2, 'Tên phải có ít nhất 2 ký tự')
              }}
            />
            <ParentRegionSelect
              regionId={region.id}
              isParent={isParent}
              onIsParentChange={setIsParent}
              value={parentId}
              onChange={setParentId}
            />
          </div>

          {/* The two slugs are what an editor compares against each other (#035). */}
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <FormTextField name='slug' label='Slug (EN)' placeholder='europe' />
            <FormTextField name='slugVi' label='Slug (VI) — SEO' placeholder='chau-au' />
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            {/* Icon first, as on a country (vande-1411 #029). */}
            <ImageUploadField
              label='Icon'
              currentUrl={region.iconUrl}
              onFileSelect={setIconFile}
              file={iconFile}
            />
            <ImageUploadField
              label='Ảnh đại diện'
              currentUrl={region.avatarUrl}
              onFileSelect={setAvatarFile}
              file={avatarFile}
            />
          </div>

          <div className='grid grid-cols-2 gap-4'>
            <FormSwitchField name='isPopular' label='Nổi bật' />
            <FormSwitchField name='isActive' label='Hoạt động' />
          </div>
          {/* The five a phone shows on the home page (vande-1411 #021). */}
          <FormSelectField
            name='mobileHomeRank'
            label='Vị trí trên mobile (trang chủ)'
            options={MOBILE_HOME_RANK_OPTIONS}
          />
          {/* vande-1411 #025 */}
          <FormSelectField name='esimType' label='eSIM Type' options={ESIM_TYPE_OPTIONS} />

          <FormTextField name='providers' label='Providers' placeholder='Provider1, Provider2...' />

          <DestinationSelector
            selectedIds={selectedDestinationIds}
            onChange={setSelectedDestinationIds}
            initialDestinations={region.destinations}
          />

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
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
            noticeVi={region.noticeVi ?? ''}
            notice={region.notice ?? ''}
            onChange={(field, html) => form.setFieldValue(field, html)}
          />
        </form.Form>
      </form.AppForm>
    </FormDialog>
  );
}

export function RegionFormDialogTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} size='sm'>
        <Icons.add className='mr-2 h-4 w-4' /> Thêm khu vực
      </Button>
      <RegionFormDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
