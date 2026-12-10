'use client';

import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Icons } from '@/components/icons';
import { useMutation } from '@tanstack/react-query';
import { importEsimsExcelMutation } from '../api/mutations';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ImportEsimResultDialog } from './import-esim-result-dialog';
import type { EsimKind, ImportEsimsExcelResponse } from '../api/types';

/**
 * Hai loại eSIM của nhà mạng trong nước phải nhập riêng (#esim-noi-dia).
 *
 * Loại nằm ở nút người dùng bấm, không suy ra từ tên nhà mạng: Viettel hôm nay
 * chỉ bán gói du lịch, nhưng cùng một nhà mạng có thể bán cả hai loại. Gợi ý
 * nhà mạng cũng khác nhau theo loại, nhưng ô nhập vẫn nhận tên tự do để nhà
 * mạng mới không cần sửa code.
 */
const KIND_COPY: Record<
  EsimKind,
  {
    button: string;
    title: string;
    description: string;
  }
> = {
  domestic: {
    button: 'Import eSIM nội địa',
    title: 'Import eSIM nội địa từ Excel',
    description:
      'SIM data dùng trong nước. Gói nhập ở đây hiện trong tab "eSIM nội địa" ở trang chủ và có trang riêng cho từng nhà mạng. File có cột "eSIM Type" thì dòng Local là nội địa, dòng Travel là du lịch — cột này được ưu tiên hơn nút bấm.'
  },
  travel: {
    button: 'Import eSIM du lịch (nhà mạng VN)',
    title: 'Import eSIM du lịch của nhà mạng trong nước',
    description:
      'eSIM cho khách đi nước ngoài do nhà mạng Việt Nam bán. Gói nhập ở đây hiện trong tab Quốc gia → Việt Nam cùng các gói du lịch khác, KHÔNG vào tab eSIM nội địa. File có cột "eSIM Type" thì dòng Travel là du lịch, dòng Local là nội địa — cột này được ưu tiên hơn nút bấm.'
  }
};

export function ImportEsimExcelDialog({ kind }: { kind: EsimKind }) {
  const copy = KIND_COPY[kind];
  // Hai dialog cùng nằm trên thanh công cụ của trang eSIM, nên id phải khác
  // nhau: trùng id thì label bấm vào sẽ nhảy sang ô của dialog kia.
  const ids = { file: `esim-file-${kind}` };
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportEsimsExcelResponse | null>(null);
  const [resultDialogOpen, setResultDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { mutate, isPending } = useMutation({
    ...importEsimsExcelMutation,
    onSuccess: (data) => {
      toast.success(
        `Import ${kind === 'domestic' ? 'eSIM nội địa' : 'eSIM du lịch'} hoàn tất: ${data.created} tạo mới, ${data.skipped} bỏ qua, ${data.planCreated} plan tạo mới`
      );
      handleReset();
      setOpen(false);
      setImportResult(data);
      setResultDialogOpen(true);
    },
    onError: (error) => {
      toast.error(error.message || 'Import thất bại');
    }
  });

  const handleReset = useCallback(() => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    if (
      !validTypes.includes(selected.type) &&
      !selected.name.endsWith('.xlsx') &&
      !selected.name.endsWith('.xls')
    ) {
      toast.error('Chỉ chấp nhận file Excel (.xlsx, .xls)');
      return;
    }

    setFile(selected);
  }, []);

  const handleSubmit = useCallback(() => {
    // No carrier to pick any more: the file's "Provider" column names each
    // row's supplier, created beforehand in "Danh sách Nhà cung cấp"
    // (vande-0612 #017).
    if (!file) {
      toast.error('Vui lòng chọn file Excel');
      return;
    }

    mutate({ file, esimKind: kind });
  }, [file, kind, mutate]);

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v) handleReset();
          setOpen(v);
        }}
      >
        <DialogTrigger asChild>
          <Button variant='outline' size='sm'>
            <Icons.upload className='mr-2 h-4 w-4' />
            {copy.button}
          </Button>
        </DialogTrigger>
        {/* Wider, and never a sideways scroll: the long notes wrap and a tall
            popup scrolls down instead (vande-0612 #010). */}
        <DialogContent className='max-h-[90vh] overflow-x-hidden overflow-y-auto break-words sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>{copy.title}</DialogTitle>
            <DialogDescription>
              {copy.description} Nhà cung cấp của từng dòng lấy theo cột &quot;Provider&quot; (sau
              cột &quot;eSIM Type&quot;) = &quot;Tên hệ thống&quot; của nhà cung cấp đã tạo trong
              Danh sách Nhà cung cấp. Nhà cung cấp chưa có thì dòng đó báo lỗi và không tạo gì.
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-4 py-4'>
            {/* File */}
            <div className='grid gap-2'>
              <Label htmlFor={ids.file}>
                File Excel <span className='text-destructive'>*</span>
              </Label>
              <div
                role='button'
                tabIndex={0}
                aria-label='Chọn file Excel'
                className={cn(
                  'border-input hover:border-ring focus-visible:ring-ring flex cursor-pointer items-center gap-3 rounded-md border border-dashed p-3 transition-colors focus-visible:ring-2 focus-visible:outline-none',
                  file && 'border-primary'
                )}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                <Icons.upload className='text-muted-foreground h-5 w-5 shrink-0' />
                <div className='min-w-0 flex-1'>
                  {file ? (
                    <div className='flex items-center gap-2'>
                      <span className='truncate text-sm font-medium'>{file.name}</span>
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        className='h-auto shrink-0 p-1'
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        <Icons.close className='h-3 w-3' />
                      </Button>
                    </div>
                  ) : (
                    <span className='text-muted-foreground text-sm'>Chọn file .xlsx hoặc .xls</span>
                  )}
                </div>
              </div>
              <input
                ref={fileInputRef}
                id={ids.file}
                type='file'
                accept='.xlsx,.xls'
                className='hidden'
                onChange={handleFileChange}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => setOpen(false)} disabled={isPending}>
              Huỷ
            </Button>
            <Button onClick={handleSubmit} isLoading={isPending}>
              Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ImportEsimResultDialog
        open={resultDialogOpen}
        onOpenChange={setResultDialogOpen}
        result={importResult}
      />
    </>
  );
}
