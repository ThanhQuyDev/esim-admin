export type ProviderDepositEntryType = 'deposit' | 'adjustment' | 'reconciliation';

export const ENTRY_TYPE_OPTIONS: {
  value: ProviderDepositEntryType;
  label: string;
  hint: string;
}[] = [
  {
    value: 'deposit',
    label: 'Nạp ký quỹ',
    hint: 'Tiền chuyển vào tài khoản ký quỹ của nhà cung cấp.'
  },
  {
    value: 'adjustment',
    label: 'Điều chỉnh',
    hint: 'Phí, hoàn tiền từ nhà cung cấp, hoặc sửa số nhập sai. Nhập số âm để trừ.'
  },
  {
    value: 'reconciliation',
    label: 'Đối soát',
    hint: 'Chỉ ghi nhận số dư nhà cung cấp báo, không cộng trừ tiền ký quỹ.'
  }
];

/** The currency an entry is typed in (vande-0612 #023). */
export type ProviderDepositCurrency = 'VND' | 'USD';

export const CURRENCY_OPTIONS: { value: ProviderDepositCurrency; label: string }[] = [
  { value: 'VND', label: 'VNĐ' },
  { value: 'USD', label: 'USD ($)' }
];

export type ProviderDepositEntry = {
  id: number;
  provider: string;
  type: ProviderDepositEntryType;
  amountVnd: number | string;
  reportedBalanceVnd: number | string | null;
  /** As typed, in `currency`; absent on an API that predates #023. */
  currency?: ProviderDepositCurrency;
  amount?: number | string | null;
  reportedBalance?: number | string | null;
  /** VND for one dollar, on a USD entry. */
  exchangeRate?: number | string | null;
  note: string | null;
  occurredAt: string;
  createdAt: string;
  updatedAt: string;
};

export type ProviderDepositSummary = {
  provider: string;
  totalDepositedVnd: number;
  totalSpentVnd: number;
  expectedBalanceVnd: number;
  reportedBalanceVnd: number | null;
  reportedAt: string | null;
  /** reported − expected. Non-zero means the books drifted. */
  differenceVnd: number | null;
  entryCount: number;
  /** The currency its latest money entry was typed in (vande-0612 #023). */
  currency?: ProviderDepositCurrency;
  /**
   * The row in dollars: dollar entries as typed, VND figures and the spend at
   * today's rate. Null without a rate (vande-0612 #023).
   */
  usd?: {
    deposited: number;
    spent: number;
    expected: number;
    reported: number | null;
    difference: number | null;
  } | null;
};

export type ProviderDepositSummaryResponse = {
  data: ProviderDepositSummary[];
  /** VND for one dollar now, for the USD view (vande-0612 #023). */
  usdToVndRate?: number | null;
};

export type ProviderDepositEntriesResponse = {
  data: ProviderDepositEntry[];
  totalCount: number;
};

export type ProviderDepositEntryFilters = {
  provider?: string;
  page?: number;
  limit?: number;
};

export type CreateProviderDepositEntryPayload = {
  provider: string;
  type?: ProviderDepositEntryType;
  amountVnd?: number;
  reportedBalanceVnd?: number | null;
  currency?: ProviderDepositCurrency;
  amount?: number;
  reportedBalance?: number | null;
  exchangeRate?: number;
  note?: string | null;
  occurredAt?: string;
};

export type UpdateProviderDepositEntryPayload = Partial<
  Omit<CreateProviderDepositEntryPayload, 'provider'>
>;
