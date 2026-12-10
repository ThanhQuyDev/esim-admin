import type { PlanPurchaseKind } from '@/lib/plan-purchase-kind';

export type Esim = {
  id: number;
  orderItemId: number;
  /** The order the eSIM was bought in (doitac-1410 #069). */
  orderNumber?: string | null;
  userId: number;
  planId: number;
  iccid: string;
  smdpAddress: string;
  activationCode: string;
  lpa: string;
  matchId: string;
  qrcode: string;
  directAppleInstallationUrl: string;
  apnValue: string;
  isRoaming: boolean;
  status: string;
  /**
   * What the list shows and filters by — sold / active / expired… worked out by
   * the API from activation and expiry (#024, test round 4).
   */
  lifecycleStatus?: string;
  /** A partner's report still open on it (vande-2011 #010). */
  partnerReport?: 'fault' | 'refund' | null;
  /**
   * The distribution / API partner whose account bought it (vande-2011 #027),
   * shown instead of the account's contact person. Only on the detail.
   */
  ownerPartner?: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    type: 'distribution' | 'api';
    status: string;
  } | null;
  dataUsed: string;
  dataTotal: string;
  expiresAt: string | null;
  activatedAt: string | null;
  /** Added to a phone (downloaded / installed) at — from the supplier (vande #011). */
  installedAt?: string | null;
  /** The phone's EID once the eSIM is on it (vande #011). */
  eid?: string | null;
  /** Phone model the supplier reports, e.g. "iPhone 17 Pro Max". */
  deviceModel?: string | null;
  esimTranNo: string;
  provider: string;
  phoneNumber: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  plan: EsimPlan | null;
  /**
   * Paid topups against this eSIM's ICCID, derived server-side from the orders
   * (#025). 0 means it has never been topped up.
   */
  topupCount?: number;
  lastTopupAt?: string | null;
  /** Days the customer picked for a day pass; null for fixed plans (vande #006). */
  chosenDays?: number | null;
  /** Added to the plan by finished top-ups (vande-0411 #019). */
  addedDays?: number;
  addedDataMb?: number;
};

export type EsimUser = {
  phoneNumber?: string | null;
  id: number;
  email: string;
  provider: string;
  socialId: string;
  firstName: string;
  lastName: string;
  photo: { id: string; path: string } | null;
  role: { id: number; name: string };
  status: { id: number; name: string };
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type EsimDestination = {
  id: number;
  name: string;
  slug: string;
  countryCode: string;
  flagUrl: string | null;
  avatarUrl: string | null;
};

/** A refund request sent to the supplier (vande-0411 #009). */
export type EsimSupplierRefund = {
  supplier: string;
  requestId: string;
  status: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EsimPlan = {
  id: number;
  provider: string;
  providerPlanId: string;
  name: string;
  slug: string;
  countryCode: string;
  destination: EsimDestination | null;
  durationDays: number;
  dataMb: number;
  /** Call minutes / SMS included; both null on a data-only plan (#008). */
  call: number | null;
  sms: number | null;
  /** Domestic eSIM (tab "eSIM nội địa"); expires on its imported date (vande #002). */
  isDomesticEsim?: boolean;
  /**
   * Whether its eSIMs can be refunded (doitac-1410 #080): set by hand, else by
   * the rule. Refundable eSIMs are the roaming ones.
   */
  isRefundable?: boolean;
  isLocalInventory?: boolean;
  costPrice: number;
  price: number;
  retailPrice: number;
  /** Dollar prices, also for plans quoted in đồng (vande #005). */
  usdPrice?: number | null;
  usdCostPrice?: number | null;
  usdRetailPrice?: number | null;
  currency: string;
  type: string;
  topUp: boolean;
  speed: string;
  operatorName: string;
  isActive: boolean;
  /** Topup / Addon / Không (vande-0411 #015). */
  purchaseKind?: PlanPurchaseKind;
  /** Fields the eSIM detail page shows (vande #022). */
  standardName?: string | null;
  isAddOn?: boolean;
  vndCostPrice?: number | null;
  /** The same cost to the đồng; the figure to show (vande-0411 #004). */
  vndCostExact?: number | null;
  vndPrice?: number | null;
  fupSpeed?: string | null;
  apn?: string | null;
  ipExport?: string | null;
  isKyc?: boolean | null;
  hotSpotAllow?: string | null;
  /** When the days start counting, per supplier (vande-0411 #026). */
  validityStart?: import('@/lib/plan-validity-start').PlanValidityStart | null;
  dailyResetPolicy?: 'rolling_24h' | 'calendar_day' | null;
  /** Hours east of UTC, for a calendar-day reset. */
  dailyResetUtcOffset?: number | null;
  region?: { id: number; name: string } | null;
  appSupport?: {
    tiktokIos: boolean;
    tiktokAndroid: boolean;
    tiktokAllDevices: boolean;
    chatGpt: boolean;
    known: boolean;
  };
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

/** One topup applied to an eSIM, from the snapshot its order stored (#026). */
export type EsimTopup = {
  orderId: number;
  orderNumber: string;
  packageId: string | null;
  packageName: string | null;
  dataText: string | null;
  durationDays: number | null;
  isUnlimited: boolean;
  vndPrice: number;
  vndCostPrice: number;
  provider: string | null;
  createdAt: string;
};

/** The first package, then each top-up or add-on (vande-0411 #020). */
export type EsimPackage = {
  kind: 'initial' | 'topup' | 'addon';
  orderId: number | null;
  orderNumber: string | null;
  name: string | null;
  dataText: string | null;
  isUnlimited: boolean;
  perDay: boolean;
  durationDays: number | null;
  status: 'active' | 'waiting' | 'expired' | 'processing';
  createdAt: string | null;
  activatedAt: string | null;
  expiresAt: string | null;
  vndPrice: number | null;
};

export type EsimDetail = Esim & {
  packages?: EsimPackage[];
  user: EsimUser | null;
  plan: EsimPlan | null;
  /** Newest first. Only the detail endpoint returns this (#026). */
  topups?: EsimTopup[];
  supplierRefunds?: EsimSupplierRefund[];
};

export type EsimFilters = {
  page?: number;
  limit?: number;
  filters?: string;
  sort?: string;
};

export type EsimsResponse = {
  data: Esim[];
  hasNextPage: boolean;
  totalCount: number;
};

export type EsimType = 'daily' | 'unlimited' | 'unlimited-reduce' | 'fixed';

export type CreateEsimPayload = {
  iccid: string;
  smdpAddress?: string;
  activationCode?: string;
  lpa?: string;
  matchId?: string;
  qrcode?: string;
  directAppleInstallationUrl?: string;
  apnValue?: string;
  isRoaming?: boolean;
  status?: string;
  provider?: string;
  phoneNumber?: string;
  planId?: number;
  userId?: number;
  dataTotal?: string;
  expiresAt?: string | null;
};

export type UpdateEsimPayload = Partial<CreateEsimPayload>;

/**
 * Hai loại eSIM của nhà mạng trong nước, nhập bằng hai nút riêng (#esim-noi-dia):
 *
 * - `domestic` — eSIM nội địa, SIM data dùng trong nước, có tab riêng ở trang
 *   chủ cạnh Quốc gia / Khu vực.
 * - `travel`   — eSIM du lịch do nhà mạng Việt Nam bán (Viettel), nằm trong
 *   Quốc gia → Việt Nam cùng các gói du lịch khác.
 */
export type EsimKind = 'domestic' | 'travel';

export type ImportEsimsExcelPayload = {
  file: File;
  /**
   * No longer sent by the import dialog: the file's "Provider" column names
   * each row's supplier (vande-0612 #017).
   */
  provider?: string;
  esimKind: EsimKind;
};

export type ImportEsimsExcelError =
  | string
  | {
      row?: number;
      iccid?: string;
      error?: string;
      message?: string;
    };

export type ImportEsimsExcelResponse = {
  total: number;
  created: number;
  skipped: number;
  planCreated: number;
  /** Existing plans whose prices were refreshed from the uploaded file. */
  planUpdated: number;
  /** Unsold eSIMs moved to the plan their row now names (vande #001). */
  esimMoved?: number;
  errors: ImportEsimsExcelError[];
  message?: string;
};
