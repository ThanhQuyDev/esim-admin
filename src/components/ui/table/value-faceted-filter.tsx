'use client';

import * as React from 'react';
import { CheckIcon } from '@radix-ui/react-icons';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export type ValueFilterOption = {
  value: string;
  label: string;
  /** Extra words the search box matches (email, id…). */
  keywords?: string[];
};

/** Accents optional in the search box: "tho" finds "Thọ". */
function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

/**
 * A one-value filter that looks and behaves like the eSIM and plan lists'
 * faceted filters (vande-0612 #049): a dashed button with the title and the
 * value picked, a list with check boxes, and "Clear filters" at the bottom of
 * the list while the filter is set. For filters kept in the URL rather than in
 * a table column, so the value is passed in and changes go out.
 */
export function ValueFacetedFilter({
  title,
  options,
  value,
  onChange,
  selectedLabel,
  searchPlaceholder,
  testId
}: {
  title: string;
  options: readonly ValueFilterOption[];
  /** The value picked, or null for none (all). */
  value: string | null;
  onChange: (value: string | null) => void;
  /** The badge text when the value is not among the options (yet). */
  selectedLabel?: string;
  searchPlaceholder?: string;
  testId?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const picked = value ? options.find((option) => option.value === value) : undefined;
  const badge = value ? (picked?.label ?? selectedLabel ?? value) : null;

  const pick = (next: string | null) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          size='sm'
          className='h-9 border-dashed'
          aria-label={`Lọc theo ${title}`}
          data-testid={testId}
        >
          {badge ? (
            <span
              role='button'
              tabIndex={0}
              aria-label={`Bỏ lọc ${title}`}
              data-testid={testId ? `${testId}-reset` : undefined}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                pick(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  pick(null);
                }
              }}
              className='rounded-sm opacity-70 transition-opacity hover:opacity-100'
            >
              <Icons.xCircle />
            </span>
          ) : (
            <Icons.plusCircle />
          )}
          {title}
          {badge && (
            <>
              <Separator
                orientation='vertical'
                className='mx-0.5 data-[orientation=vertical]:h-4'
              />
              <Badge
                variant='secondary'
                className='max-w-[14rem] truncate rounded-sm px-1 font-normal'
                data-testid={testId ? `${testId}-value` : undefined}
              >
                {badge}
              </Badge>
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          'p-0',
          options.some((option) => option.label.length > 24) ? 'w-[22rem]' : 'w-[14rem]'
        )}
        align='start'
      >
        <Command filter={(itemValue, search) => (plain(itemValue).includes(plain(search)) ? 1 : 0)}>
          <CommandInput placeholder={searchPlaceholder ?? title} />
          <CommandList className='max-h-full'>
            <CommandEmpty>Không tìm thấy kết quả.</CommandEmpty>
            <CommandGroup className='max-h-[18.75rem] overflow-x-hidden overflow-y-auto'>
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <CommandItem
                    key={option.value}
                    value={[option.label, option.value, ...(option.keywords ?? [])].join(' ')}
                    title={option.label}
                    onSelect={() => pick(isSelected ? null : option.value)}
                  >
                    <div
                      className={cn(
                        'border-primary flex size-4 items-center justify-center rounded-sm border',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'opacity-50 [&_svg]:invisible'
                      )}
                    >
                      <CheckIcon />
                    </div>
                    <span className='truncate'>{option.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {value && (
              <>
                <CommandSeparator />
                <CommandGroup forceMount>
                  <CommandItem
                    forceMount
                    value='__clear_filters__'
                    onSelect={() => pick(null)}
                    className='justify-center text-center'
                    data-testid='filter-clear'
                  >
                    Clear filters
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
