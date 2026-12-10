'use client';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Faq } from '../../api/types';
import { Column, ColumnDef } from '@tanstack/react-table';
import { Icons } from '@/components/icons';
import { htmlToText } from '@/lib/html-text';
import { formatCreatedAt } from '@/components/ui/table/created-date-range';
import { CellAction } from './cell-action';

export const columns: ColumnDef<Faq>[] = [
  {
    // Row selection for the bulk status / delete actions (#051).
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label='Chọn tất cả'
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label='Chọn hàng'
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 40
  },
  {
    id: 'name',
    accessorKey: 'question',
    header: ({ column }: { column: Column<Faq, unknown> }) => (
      <DataTableColumnHeader column={column} title='Câu hỏi' />
    ),
    cell: ({ row }) => (
      <span className='line-clamp-2 max-w-sm font-medium'>{row.original.question}</span>
    ),
    meta: {
      label: 'Câu hỏi',
      // The one search box (vande #084); a path like /home finds a page's FAQs.
      placeholder: 'Tìm câu hỏi, câu trả lời, hoặc gõ trang (vd: /home)...',
      variant: 'text' as const,
      icon: Icons.search,
      inputClassName: 'h-9 w-full sm:w-[420px]'
    },
    enableColumnFilter: true
  },
  {
    id: 'answer',
    accessorKey: 'answer',
    header: 'Câu trả lời',
    cell: ({ row }) => {
      // The answer is stored as HTML, so the raw value showed its `<p>` tags in
      // the cell (#050). Text only — the full markup is in the edit form.
      const preview = htmlToText(row.original.answer);
      return (
        <span className='line-clamp-2 max-w-sm text-sm' title={preview}>
          {preview || <span className='text-muted-foreground/50'>—</span>}
        </span>
      );
    },
    enableSorting: false
  },
  {
    id: 'language',
    accessorKey: 'language',
    header: 'Ngôn ngữ',
    cell: ({ row }) => <Badge variant='outline'>{row.original.language.toUpperCase()}</Badge>,
    enableSorting: false
  },
  {
    // Keyed `pageUrl` (the URL param) so the page filter box is its own (v3 #004):
    // the question box matched answers too, so "destination" also found /en/home.
    id: 'pageUrl',
    accessorKey: 'url',
    header: 'URL',
    // Every page the question shows on, one per line (vande-0612 #040).
    cell: ({ row }) => {
      const urls = row.original.urls?.length
        ? row.original.urls
        : row.original.url
          ? [row.original.url]
          : [];
      return urls.length ? (
        <div className='flex flex-col gap-0.5'>
          {urls.map((url) => (
            <span key={url} className='text-muted-foreground text-sm'>
              {url}
            </span>
          ))}
        </div>
      ) : (
        <span className='text-muted-foreground/50 text-sm'>—</span>
      );
    },
    meta: {
      label: 'Trang',
      placeholder: 'Lọc theo trang (vd: /home, destination)...',
      variant: 'text' as const,
      icon: Icons.link
    },
    // Folded into the one search box: type the page, e.g. /home (vande #084).
    enableColumnFilter: false,
    enableSorting: false
  },
  {
    id: 'sortOrder',
    accessorKey: 'sortOrder',
    header: ({ column }: { column: Column<Faq, unknown> }) => (
      <DataTableColumnHeader column={column} title='Thứ tự' />
    )
  },
  {
    // When it was added (vande #041); the list is newest first.
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: 'Thời gian tạo',
    cell: ({ row }) => (
      <span className='text-muted-foreground text-sm whitespace-nowrap'>
        {formatCreatedAt(row.original.createdAt)}
      </span>
    ),
    enableSorting: false
  },
  {
    // When it was last changed (vande #083).
    id: 'updatedAt',
    accessorKey: 'updatedAt',
    header: 'Thời gian cập nhật',
    cell: ({ row }) => (
      <span className='text-muted-foreground text-sm whitespace-nowrap'>
        {formatCreatedAt(row.original.updatedAt)}
      </span>
    ),
    enableSorting: false
  },
  {
    id: 'isActive',
    accessorKey: 'isActive',
    header: 'Hoạt động',
    cell: ({ row }) => (
      <Badge variant={row.original.isActive ? 'default' : 'secondary'}>
        {row.original.isActive ? 'Hoạt động' : 'Không hoạt động'}
      </Badge>
    ),
    enableSorting: false,
    enableColumnFilter: true,
    meta: {
      label: 'Trạng thái',
      // Single-select: the API filter is one boolean, not a set (#050).
      variant: 'select' as const,
      options: [
        { value: 'true', label: 'Hoạt động' },
        { value: 'false', label: 'Không hoạt động' }
      ]
    }
  },
  { id: 'actions', cell: ({ row }) => <CellAction data={row.original} /> }
];
