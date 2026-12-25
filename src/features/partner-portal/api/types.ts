import type { PlanValidityStart } from '@/lib/plan-validity-start';
import type { PlanPurchaseKind } from '@/lib/plan-purchase-kind';

export type PartnerType = 'distribution' | 'kol';
export type PartnerLegalType = 'individual' | 'company';
export type PartnerStatus = 'pending' | 'active' | 'hold' | 'disabled' | 'rejected';

export type MyPartner = {
  /** Admin ticked this partner as allowed to name their own link code (#014). */
  canCustomLinkCode?: boolean;
  id: number;
  userId: number;
  partnerType: PartnerType;
  legalType: PartnerLegalType;
  companyName: string | null;
  taxCode: string | null;
  businessAddress: string | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  channelInfo: Record<string, unknown> | null;
  status: PartnerStatus;
  tierCode: string | null;
  /**
   * Ticked by an admin: this distribution partner may also run the affiliate
   * programme, which is what puts the four marketing menus in their portal
   * (#048).
   */
  canAffiliate?: boolean;
  rejectionReason: string | null;
  notes: string | null;
  createdAt: string;
  /** Saved payout account; each withdrawal snapshots it at request time. */
  brandInfo: Record<string, unknown> | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  bankBranch: string | null;
  /**
   * "Nạp tiền thủ công": top-ups are reported with proof and confirmed by
   * esim.vn, instead of a QR or card that credits itself (vande #068/#069).
   */
  depositMode?: 'auto' | 'manual';
};

export type UpdateMyProfilePayload = {
  contactName?: string;
  contactPhone?: string;
  companyName?: string;
  taxCode?: string;
  businessAddress?: string;
  channelInfo?: Record<string, unknown>;
  brandInfo?: Record<string, unknown>;
  // Bank details are not here: changing them needs the emailed code (#005).
};

export type BankAccountChangePayload = {
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  bankBranch?: string;
};

export type BankAccountChangeRequested = {
  /** Masked address the code went to, e.g. `th****@esim.vn`. */
  sentTo: string;
  expiresAt: string;
};

export type MyWalletSummary = {
  /**
   * "Không cần ký quỹ" (vande #056): the balance is what is left of this
   * month's credit limit, refilled at 0h on the 1st; null on a deposit.
   */
  creditLimit?: {
    limitVnd: number;
    usedVnd: number;
    remainingVnd: number;
  } | null;
  balanceVnd: number;
  availableBalanceVnd: number;
  pendingPayoutVnd: number;
  /** Commission earned but still awaiting reconciliation. */
  pendingCommissionVnd?: number;
  /** Smallest withdrawal, from "Cấu hình chung" (doitac-1410 #010). */
  payoutMinVnd?: number;
  /** Largest withdrawal, null = none, from "Cấu hình chung" (doitac-3010 #041). */
  payoutMaxVnd?: number | null;
  /** Deposit promotions running now (doitac-1410 #015). */
  depositPromotions?: {
    name: string;
    bonusPercent: number;
    minDepositVnd: number;
    maxBonusVnd: number | null;
    endsAt: string;
  }[];
  /** Commission clawed back after payout, netted off the next period (#007). */
  carriedDebtVnd?: number;
  /** Lifetime paid out and how many payments that was (#029). */
  withdrawnVnd?: number;
  payoutCount?: number;
  status: 'active' | 'locked';
  /**
   * The rules the top-up form has to state, from the server (#047), so the
   * screen and the validation cannot drift apart.
   */
  topupPolicy?: {
    minVnd: number;
    maxVnd: number;
    /** Taken out of a card top-up: send 100.000đ, 94.000đ is credited. */
    cardFeePercent: number;
  };
  /**
   * Below this the screen nudges the partner to top up (#077). A warning,
   * never a block: running out mid-order is what it exists to prevent.
   */
  lowDepositWarningVnd?: number;
};

export type MyWalletTransaction = {
  id: number;
  type: string;
  amountVnd: number;
  balanceAfterVnd: number;
  orderId: number | null;
  reason: string | null;
  createdAt: string;
  /** "Mã đối chiếu": the order, WD-… or the deposit code (doitac-0911 #015). */
  reference?: string | null;
};

/** One line of "Lịch sử giao dịch" (doitac-1410 #031). */
export type MyLedgerKind =
  | 'purchase'
  | 'refund'
  | 'deposit'
  | 'payout'
  | 'adjustment'
  | 'commission';

export type MyLedgerRow = {
  id: number;
  createdAt: string;
  type: string;
  kind: MyLedgerKind;
  kindLabel: string;
  code: string | null;
  description: string;
  /** An eSIM purchase or its refund: the order's products (doitac-0911 #016). */
  products?: { planName: string; quantity: number; vndPrice: number }[];
  amountVnd: number;
  balanceAfterVnd: number;
};

export type MyLedgerFilters = {
  code?: string;
  kind?: string;
  from?: string;
  to?: string;
};

export type PartnerTopupMethod = 'bank_transfer' | 'card' | 'manual_transfer';

export type MyDepositRequest = {
  id: number;
  amountVnd: number;
  /** How the partner paid (#047). Older rows predate the choice. */
  method?: PartnerTopupMethod;
  /** OnePay's fee on a card top-up; zero for a transfer. */
  feeVnd?: number;
  /** What actually reached the wallet: amount less fee. */
  creditedVnd?: number | null;
  bankTransferCode: string;
  qrUrl?: string;
  accountNumber?: string;
  accountName?: string;
  bankCode?: string;
  /** Where to send the partner to pay by card (#047). */
  paymentUrl?: string;
  paymentRef?: string;
  /** The promotion bonus this top-up earns once paid (doitac-3010 #023). */
  expectedBonusVnd?: number;
  promotionName?: string | null;
  promotionBonusPercent?: number | null;
  status: 'pending' | 'confirmed' | 'cancelled' | 'rejected';
  /** Why esim.vn refused it (doitac-1410 #063). */
  rejectionReason?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  rejectedAt?: string | null;
  /** A manual top-up as the partner reported it (vande #069). */
  transferContent?: string | null;
  partnerNote?: string | null;
  proofFiles?: DepositProofFile[];
};

/** A proof file of a manual top-up (vande #069). */
export type DepositProofFile = {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
};

export type CreateManualDepositPayload = {
  amountVnd: number;
  transferContent: string;
  note?: string;
  files: File[];
};

export type CreateDepositRequestPayload = {
  amountVnd: number;
  method?: PartnerTopupMethod;
};

export type MyLink = {
  id: number;
  code: string;
  label: string;
  targetPath: string | null;
  /** `iframe`: the partner's embeddable shop (iframe-kol-v36). */
  kind?: 'link' | 'iframe';
  /** The sites an iframe may be shown on. */
  embedDomains?: string[];
  /** The iframe's main colour (#rrggbb); null = esim.vn's yellow. */
  embedColor?: string | null;
  /** `suspended` = "Bị đình chỉ" while the account is held or locked (doitac-1410 #004). */
  status: 'active' | 'inactive' | 'suspended';
  clickCount: number;
  conversionCount: number;
  totalCommissionVnd: number;
  createdAt: string;
  /** Set when the link was deleted — it then shows as "Đã xóa" (#054). */
  deletedAt?: string | null;
  // doitac-1410 #018:
  /** Clicks, orders and commission over the window the list asked for. */
  periodClicks?: number;
  /**
   * Of those, the clicks whose landing page really showed, and the share that
   * never got there — bots, prefetches, closed tabs (doitac-3010 #018).
   */
  periodValidClicks?: number;
  periodLandingDropRate?: number | null;
  periodOrders?: number;
  periodCommissionVnd?: number;
  /** Renames and destination changes. */
  editCount?: number;
  lastChangedAt?: string | null;
  lastClickedAt?: string | null;
  /** Until when the partner can bring a deleted link back. */
  restorableUntil?: string | null;
  /** Suspended by esim.vn, this link alone — appealable. */
  suspendedByAdmin?: boolean;
  suspendedReason?: string | null;
  appealedAt?: string | null;
  // Deleted links (doitac-1410 #019):
  /** `partner` or `admin`. */
  deletedBy?: string | null;
  /** Restores in the last 30 days; from the second on an admin decides. */
  restoreCount?: number;
  canSelfRestore?: boolean;
  restoreRequestedAt?: string | null;
  restoreRequestReason?: string | null;
};

/** "Hiệu suất theo kênh" (doitac-1410 #019). */
export type MyChannelPerformanceRow = {
  channel: string;
  links: number;
  clicks: number;
  orders: number;
  revenueVnd: number;
  commissionVnd: number;
  conversionPercent: number;
};

export type MyChannelPerformance = {
  channels: MyChannelPerformanceRow[];
  total: Omit<MyChannelPerformanceRow, 'channel'>;
};

/** The link list's filters and order (doitac-1410 #018). */
export type MyLinksQuery = {
  /** Marketing links (default) or the partner's iframes. */
  kind?: 'link' | 'iframe';
  status?: string;
  channel?: string;
  from?: string;
  to?: string;
  createdFrom?: string;
  createdTo?: string;
  sort?: string;
};

/** One thing that happened to a link (doitac-1410 #018). */
export type MyLinkEvent = {
  id: number;
  action: string;
  actorRole: 'partner' | 'admin' | 'system';
  detail: Record<string, unknown> | null;
  createdAt: string;
};

/** A link for its detail popup (doitac-1410 #018). */
export type MyLinkDetail = MyLink & {
  statusSince: string;
  createdBy: string;
  lastChangedBy: string;
  retargetCount: number;
  events: MyLinkEvent[];
};

export type CreateLinkPayload = {
  label: string;
  targetPath?: string;
  kind?: 'link' | 'iframe';
  embedDomains?: string[];
  embedColor?: string | null;
};
export type UpdateLinkPayload = {
  label?: string;
  targetPath?: string;
  isActive?: boolean;
  embedDomains?: string[];
  embedColor?: string | null;
};

export type MyCommission = {
  id: number;
  orderId: number;
  linkId: number | null;
  commissionVnd: number;
  tierSnapshot: string | null;
  status: 'pending' | 'credited' | 'reversed';
  createdAt: string;
};

export type MyPayout = {
  id: number;
  amountVnd: number;
  bankAccountInfo: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  /** On a refusal, the reason the admin gave — the partner reads it here (#069). */
  adminNote: string | null;
  /** "2026-09": raised by the system with that month's statement (doitac-1410 #012). */
  reconciliationPeriod?: string | null;
  createdAt: string;
};

export type CreatePayoutPayload = {
  amountVnd: number;
  bankAccountInfo?: string;
};

export type PartnerApplyPayload = {
  /** The hidden field only a script fills in (vande-0411 #006). */
  website?: string;
  partnerType: PartnerType;
  legalType: PartnerLegalType;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  password: string;
  companyName?: string;
  taxCode?: string;
  businessAddress?: string;
  channelInfo?: Record<string, unknown>;
  notes?: string;
};

export type PartnerTier = {
  id: number;
  partnerType: PartnerType;
  tierCode: string;
  tierName: string;
  minVolumeVnd: string | number;
  /** The deposit that also earns a distribution tier (#073, doitac-1410 #045). */
  minDepositVnd?: string | number;
  commissionPercent: string | number;
  maxDiscountPercent: string | number;
  /** Days a click keeps earning this tier the order (#037). */
  attributionDays?: string | number | null;
  sortOrder: number;
  isActive: boolean;
  /** Negotiated, outside the revenue ladder (doitac-1410 #024). */
  isInternal?: boolean;
};

/** Read model behind the portal overview screen. */
export type MySummary = {
  /** Window the performance figures cover (#010). */
  range?: { from: string; to: string };
  performance: {
    clicks: number;
    orders: number;
    revenueVnd: number;
    commissionVnd: number;
  };
  lifetime: {
    clicks: number;
    orders: number;
    revenueVnd: number;
    commissionVnd: number;
  };
  /** Buyers in the window, split by whether esim.vn had seen them before (#011). */
  customers?: { newCount: number; returningCount: number };
  commissionPendingVnd: number;
  /** This month so far vs the same days of last month (#008). */
  monthOverMonth?: {
    commissionVnd: number;
    previousCommissionVnd: number;
    commissionGrowthPercent: number;
  };
  wallet: MyWalletSummary;
  tier: {
    current: PartnerTier | null;
    next: PartnerTier | null;
    /**
     * When the current tier took effect (#042). Orders placed before it keep
     * the rate of the tier that was in force then — nothing is recalculated
     * backwards.
     */
    effectiveFrom?: string | null;
    /** The month counted towards next month's tier, `YYYY-MM` (vande #053). */
    period?: string;
    /** Valid revenue so far this month — next month's tier rests on it. */
    monthRevenueVnd?: number;
    toNextTierVnd: number;
    /** Still missing this month to stay on the current tier next month. */
    toKeepTierVnd?: number;
    progressPercent: number;
    /** A negotiated tier outside the revenue ladder (doitac-1410 #024). */
    isInternal?: boolean;
  };
};

/** One row of "điểm đến mua nhiều" on the partner dashboard (#012). */
export type MyTopDestination = {
  name: string;
  plansPurchased: number;
  revenueVnd: number;
};

export type MyOrderItem = {
  planName: string;
  quantity: number;
  /** Line price and whether this product was refunded (#023). */
  vndPrice?: number;
  refunded?: boolean;
  /** eSIMs of this line refunded one by one (#056). */
  refundedQuantity?: number;
};

export type MyOrder = {
  orderNumber: string;
  status: string;
  /** Revenue after refunds — what the order is worth now (#018). */
  vndPrice: number;
  grossVndPrice?: number;
  refundedVnd?: number;
  createdAt: string;
  commissionVnd: number | null;
  commissionStatus: 'unpaid' | 'pending' | 'credited' | 'reversed' | 'rejected' | null;
  /** Why a refused order earned nothing (doitac-1410 #027). */
  rejectionReason?: string | null;
  linkCode: string | null;
  /** Rate this order paid, read back from the money (#026). */
  commissionPercent?: number | null;
  /** Discount code the order came in on, when it was not a link (#024). */
  couponCode?: string | null;
  /** What the code gave the customer (doitac-1410 #021). */
  couponDiscountType?: 'percent' | 'fixed' | string | null;
  /** Percent, or VND for a fixed code. */
  couponDiscountValue?: number | null;
  /** What the code took off this order, in VND. */
  couponDiscountVnd?: number | null;
  /** Whether esim.vn had seen this buyer before this order (#021). */
  customerType?: 'new' | 'returning';
  esimCount: number;
  items: MyOrderItem[];
};

export type MyTicket = {
  id: number;
  /**
   * `HT-000123` — the same reference that appears in the subject line of the
   * support emails, so a partner can match the portal against their inbox (#060).
   */
  ticketNumber: string | null;
  customerEmail: string;
  subject: string;
  description: string;
  orderId: string | null;
  status: string;
  /** Files sent with the request itself (doitac-3010 #006). */
  attachments?: string[] | null;
  /** Who wrote last, and when the partner last opened it (doitac-3010 #012). */
  lastReplyRole?: 'customer' | 'admin' | null;
  lastReplyAt?: string | null;
  customerSeenAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateTicketPayload = {
  customerEmail: string;
  subject: string;
  description: string;
  orderId?: string;
  /** Files sent with the request (doitac-1410 #023). */
  attachments?: string[];
};

/** A discount a partner funds out of their own commission (#028). */
export type CreateCouponPayload = {
  code: string;
  discountPercent: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  expiresAt?: string;
  maxUsage?: number;
  maxUsagePerUser?: number;
};

export type MyCoupon = {
  id: number;
  code: string;
  discountPercent: number;
  /** % off or a flat amount off (vande #054). */
  discountType?: 'percent' | 'fixed';
  /** Flat amount off, for a `fixed` code. */
  discountAmount?: number;
  /** Ceiling on a % code; null = no ceiling. */
  maxDiscountAmount?: number | null;
  /** Minimum order to use the code; null = none. */
  minOrderAmount?: number | null;
  /** Uses per customer; null = no limit. */
  maxUsagePerUser?: number | null;
  usageCount: number;
  maxUsage: number | null;
  expiresAt: string | null;
  isActive: boolean;
  /** "Bị đình chỉ": the account is held or locked (doitac-1410 #004). */
  suspended?: boolean;
  /** Paid orders of THIS partner that used the code. */
  myOrders: number;
  discountGivenVnd: number;
};

export type MyTierEvaluation = {
  id: number;
  evaluatedAt: string;
  /** The month reviewed, `YYYY-MM`; null on a change by hand (vande #053). */
  period?: string | null;
  revenueVnd: string | number;
  /** What a distribution partner deposited over the month (doitac-3010 #030). */
  depositVnd?: string | number;
  validOrders: number;
  tierBefore: string | null;
  tierAfter: string | null;
  result: 'promoted' | 'demoted' | 'unchanged' | 'manual';
};

/** Branding a partner sets for their own portal page. */
/** "Cấu hình thương hiệu" (doitac-1410 #044) — read by the eSIM email too. */
export type PartnerBrandInfo = {
  displayName?: string;
  logoUrl?: string;
  logoPosition?: 'left' | 'center' | 'right';
  tagline?: string;
  website?: string;
  /** "Số điện thoại" (doitac-0911 #019). */
  supportPhone?: string;
  supportEmail?: string;
  primaryColor?: string;
  showUsageCheck?: boolean;
  showInstallGuide?: boolean;
};

/** One attributed order in full, with its attribution timeline (#026). */
export type MyOrderDetail = {
  orderNumber: string;
  status: string;
  createdAt: string;
  items: MyOrderItem[];
  revenueVnd: number;
  refundedVnd: number;
  commissionVnd: number | null;
  commissionPercent: number | null;
  commissionStatus: 'unpaid' | 'pending' | 'credited' | 'reversed' | 'rejected' | null;
  /** Why a refused order earned nothing (doitac-1410 #027). */
  rejectionReason?: string | null;
  source: { type: 'link' | 'coupon'; code: string | null };
  /** Each refund of the order, oldest first (doitac-1410 #020). */
  refunds?: { at: string; amountVnd: number; esimCount: number | null }[];
  timeline: {
    clickedAt: string | null;
    placedAt: string;
    activatedAt: string | null;
    creditedAt: string | null;
    reversedAt: string | null;
  };
};

/** One message in a support ticket thread (#032). */
export type TicketMessage = {
  id: number;
  ticketId: number;
  authorRole: 'customer' | 'admin';
  authorName: string | null;
  body: string;
  attachments: string[] | null;
  createdAt: string;
};

/**
 * Dashboard figures for a distribution partner (#043).
 *
 * A different business from the marketing side: this partner buys the eSIMs and
 * resells them, so what matters is their own buying — orders, cancellations and
 * spend, split between eSIMs and top-ups — plus how many of the eSIMs they
 * bought have actually been switched on, because one that has not is stock.
 */
export type MyDistributionSummary = {
  range: { from: string; to: string };
  total: { orders: number; cancelledOrders: number; revenueVnd: number };
  esim: { orders: number; cancelledOrders: number; revenueVnd: number };
  topup: { orders: number; cancelledOrders: number; revenueVnd: number };
  activatedEsims: { count: number; revenueVnd: number };
};

/** One bucket of the distribution partner's chart (#045). */
export type MyDistributionSeriesPoint = {
  /** Start of the bucket, as an ISO timestamp. */
  bucket: string;
  orders: number;
  activatedEsims: number;
};

/**
 * One eSIM in a distribution partner's stock (#046).
 *
 * A marketing partner never holds stock, so this has no equivalent on that
 * side: they never touch the eSIM at all.
 */
export type MyEsim = {
  iccid: string | null;
  status: string | null;
  planName: string | null;
  destination: string | null;
  orderNumber: string | null;
  /** What this one eSIM cost, the line total spread over the line. */
  costVnd: number;
  dataUsed: number | null;
  dataTotal: number | null;
  activatedAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  /** When the eSIM was issued and its QR made — "Thời gian tạo" (doitac-3010 #028). */
  esimCreatedAt?: string | null;
  /** doitac-1410 #037 */
  planType?: string | null;
  purchaseKind?: PlanPurchaseKind;
  topUp?: boolean;
  /** doitac-1410 #038 */
  durationDays?: number | null;
  /** Finished on this eSIM, shown on its row (vande-0411 #024). */
  topupCount?: number;
  addonCount?: number;
  hasCallSms?: boolean;
  tiktokAi?: boolean;
  /** The plan allows a refund at all. */
  refundable?: boolean;
  /** A fault or refund request still waiting for esim.vn. */
  openReport?: 'fault' | 'refund' | null;
};

/** An order the distribution partner placed themselves (#046). */
export type MyPurchase = {
  orderNumber: string;
  status: string;
  orderType: string | null;
  paidVnd: number;
  /** Before any discount, so the page can show the margin. */
  listVnd: number;
  refundedVnd: number;
  /** Doanh thu bán ra theo giá niêm yết esim.vn (chốt 02/10/2026, phương án a). */
  listPriceVnd: number;
  /** Giá vốn thật đã trừ ví, đã trừ phần hoàn lại. */
  walletCostVnd: number;
  /** Doanh thu bán ra − giá vốn đã trừ ví. Âm là có thật, đừng kẹp về 0. */
  marginVnd: number;
  esimCount: number;
  createdAt: string;
  items: { planName: string | null; quantity: number; vndPrice: number }[];
  /** doitac-1410 #042 */
  deliveryEmail?: string | null;
  topupPackageName?: string | null;
  targetIccid?: string | null;
  /** The order's eSIMs, for "Báo lỗi" from the list (doitac-3010 #029). */
  esims?: { iccid: string; refundable: boolean; openReport: 'fault' | 'refund' | null }[];
  /** A fault or refund request still open on one of its eSIMs. */
  openReport?: 'fault' | 'refund' | null;
};

/** "Chi tiết đơn hàng" of a distribution partner (doitac-1410 #042). */
export type MyPurchaseDetail = {
  /** The admin's buttons work by id (vande-0411 #011). */
  orderId?: number;
  /** eSIMs still to be asked for one by one, and when the last is due (vande-1411 #003). */
  pacedProvision?: { remaining: number; endsAt: string } | null;
  orderNumber: string;
  status: string | null;
  orderType: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  paymentMethod: string;
  paidVnd: number;
  refundedVnd: number;
  /** Money that went back to the wallet, each time (doitac-1410 #058). */
  refunds?: { amountVnd: number; reason: string | null; at: string }[];
  esimCount: number;
  deliveryEmail: string | null;
  agentTotalVnd: number;
  suggestedRetailTotalVnd: number;
  topup: {
    iccid: string | null;
    packageName: string | null;
    dataText: string | null;
    durationDays: number | null;
    isUnlimited: boolean;
  } | null;
  products: {
    /** The order line, and one eSIM at the agent price (doitac-1410 #058). */
    itemId?: number;
    unitVnd?: number;
    /** eSIMs not delivered yet, and what can be done (vande-0411 #011). */
    missingEsims?: number;
    canRetryEsims?: boolean;
    supplierAccepted?: boolean;
    /** Tries so far, and when the system asks again (doitac-0911 #001). */
    provisionAttempts?: number;
    nextRetryAt?: string | null;
    /** The last try (vande-1411 #002). */
    lastAttemptAt?: string | null;
    /** Refunded or cancelled: left out of "Hàng đợi eSIM lỗi". */
    lineSettled?: boolean;
    planName: string | null;
    quantity: number;
    agentTotalVnd: number;
    suggestedRetailTotalVnd: number;
    destination: string | null;
    dataMb: number | null;
    call: number | null;
    sms: number | null;
    durationDays: number | null;
    operatorName: string | null;
    speed: string | null;
    type: string | null;
    /** doitac-3010 #005 — "Mã gói cước", KYC, topup, speed after the data. */
    planCode?: string | null;
    kycRequired?: boolean;
    purchaseKind?: PlanPurchaseKind;
    topUp?: boolean;
    throttleSpeed?: string | null;
    refundable: boolean;
    esims: {
      /** For the admin's link to the eSIM (doitac-3010 #039). */
      esimId?: number;
      iccid: string;
      status: string | null;
      activatedAt: string | null;
      expiresAt: string | null;
      dataUsed: number | null;
      dataTotal: number | null;
      openReport: 'fault' | 'refund' | null;
      /** Deposit-wallet topups refunded with it (doitac-0911 #002). */
      openTopups?: { orderNumber: string; amountVnd: number }[];
    }[];
  }[];
};

/** Một dòng trong bảng giá đối tác phân phối (#046). */
export type CataloguePlan = {
  id: number;
  /** The standard name, as the admin shows it (doitac-3010 #026). */
  name: string;
  supplierName?: string;
  slug: string;
  destinationName: string | null;
  destinationFlagUrl?: string | null;
  /** A region and its countries (doitac-3010 #026). */
  region?: {
    name: string | null;
    avatarUrl: string | null;
    countries: { name: string; flagUrl: string | null }[];
  } | null;
  /** False when nobody knows whether TikTok & AI work (doitac-3010 #026). */
  tiktokAiKnown?: boolean;
  isKyc?: boolean;
  hotSpot?: boolean | null;
  hotSpotAllow?: string | null;
  durationDays: number;
  dataMb: number;
  /** fixed / daily / unlimited / unlimited-reduce (doitac-1410 #033). */
  type?: string | null;
  purchaseKind?: PlanPurchaseKind;
  topUp?: boolean;
  hasCallSms?: boolean;
  tiktokAi?: boolean;
  // doitac-1410 #034:
  /** "Tốc độ sau giảm tốc". */
  throttleSpeed?: string | null;
  sms?: number | null;
  call?: number | null;
  /** A day pass: the partner picks 1–365 days (vande #014). */
  isAbleMultidate?: boolean;
  refundable?: boolean;
  isCheapest?: boolean;
  /** Giá đại lý × 5/3, làm tròn nghìn. */
  suggestedRetailVnd?: number;
  /** Both prices in dollars at today's rate (vande #055). */
  unitPriceUsd?: number;
  suggestedRetailUsd?: number;
  apn?: string | null;
  ipExport?: string | null;
  isNonHkIp?: boolean;
  /** "Thời điểm bắt đầu tính gói" (doitac-0911 #017). */
  validityStart?: PlanValidityStart | null;
  speed?: string | null;
  operatorName?: string | null;
  dailyResetPolicy?: string | null;
  dailyResetUtcOffset?: number | null;
  /** Giá niêm yết esim.vn. */
  listPriceVnd: number;
  /** Giá đối tác phải trả: giá vốn + % cộng thêm của hạng. */
  unitPriceVnd: number;
  marginVnd: number;
  /** false khi gói chưa có giá vốn — hiện nhưng không bấm mua được. */
  purchasable: boolean;
};

export type PartnerCatalogue = {
  plans: CataloguePlan[];
  totalCount?: number;
};

/** A cart priced by the server (doitac-1410 #035). */
export type CartQuote = {
  lines: {
    planId: number;
    /** Days of a day pass; null for a fixed plan (vande #014). */
    periodNum?: number | null;
    name: string;
    quantity: number;
    unitPriceVnd: number;
    totalVnd: number;
    listTotalVnd: number;
    rejection: string | null;
  }[];
  planCount: number;
  esimCount: number;
  totalVnd: number;
  listTotalVnd: number;
  balanceVnd: number;
  rejection: string | null;
};

export type CartPurchaseResult = {
  orderNumber: string;
  status: string;
  planCount: number;
  quantity: number;
  totalVnd: number;
  refundedVnd: number;
  esimCount: number;
  pendingEsims: number;
  /** eSIMs the supplier has not taken yet; the system asks again (doitac-0911 #001). */
  notReceivedEsims?: number;
  /** When the last eSIM of a bulk upload is asked for (vande-1411 #003). */
  provisionEta?: string | null;
};

/** An order file read for the cart, priced, one order per QR email (doitac-1410 #084). */
export type CartFilePreview = {
  lines: {
    row: number;
    slug: string;
    quantity: number;
    /** Days of a day pass; null for any other plan (vande-0411 #010). */
    days: number | null;
    email: string | null;
    planId: number | null;
    name: string | null;
    destinationName: string | null;
    unitPriceVnd: number;
    totalVnd: number;
    error: string | null;
  }[];
  orders: {
    email: string | null;
    planCount: number;
    esimCount: number;
    totalVnd: number;
  }[];
  totalVnd: number;
  balanceVnd: number;
  errorCount: number;
  rejection: string | null;
};

/** The price list's filters — the admin's, minus "Hoạt động" (doitac-1410 #033). */
export type CatalogueFilters = {
  search?: string;
  location?: string;
  duration?: string;
  data?: string;
  type?: string;
  topUp?: string;
  hasCallSms?: string;
  tiktokAi?: string;
  isCheapest?: string;
  page?: number;
  limit?: number;
};

/** Báo giá một lần mua, tính trước khi bấm (#046). */
export type PurchaseQuote = {
  quantity: number;
  unitPriceVnd: number;
  totalVnd: number;
  listUnitPriceVnd: number;
  listTotalVnd: number;
  marginVnd: number;
  marginPercent: number;
  /** The suggested retail price the list shows, × quantity (doitac-3010 #026). */
  suggestedRetailUnitVnd?: number;
  suggestedRetailTotalVnd?: number;
  suggestedMarginVnd?: number;
  /** Câu tiếng Việt vì sao chưa mua được, hoặc null khi mua được. */
  rejection: string | null;
};

export type CreatePurchasePayload = {
  planId: number;
  quantity: number;
  /** Customer the QR codes are emailed to (doitac-1410 #034). */
  recipientEmail?: string;
};

/** Một phiếu đối tác báo eSIM lỗi (#046, A4 — admin duyệt tay mới hoàn tiền). */
export type EsimFaultReport = {
  id: number;
  orderNumber: string;
  iccid: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  refundVnd: number;
  adminNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

/** "Chi tiết eSIM" on the partner portal (doitac-1410 #039). */
export type MyEsimDetail = {
  iccid: string;
  status: string | null;
  orderNumber: string;
  deliveryEmail: string | null;
  apn: string | null;
  /** The plan's slug, shown as "Mã gói cước". */
  planCode: string | null;
  ipExport: string | null;
  refundable: boolean;
  dailyResetPolicy: string | null;
  dailyResetUtcOffset: number | null;
  agentPriceVnd: number;
  suggestedRetailVnd: number;
  createdAt: string | null;
  activatedAt: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
  dataUsed: number | null;
  dataTotal: number | null;
  /** "unlimited…" reads "100 MB / ∞" (vande-1411 #044). */
  planType?: string | null;
  /** doitac-3010 #006, as on the admin's eSIM page. */
  throttleSpeed?: string | null;
  kycRequired?: boolean;
  hotspot?: boolean | null;
  hotspotAllow?: string | null;
  roaming?: boolean | null;
  phoneNumber?: string | null;
  eid?: string | null;
  deviceModel?: string | null;
  tiktokAi?: boolean | null;
  smdpAddress: string | null;
  activationCode: string | null;
  lpa: string | null;
  appleInstallUrl: string | null;
  androidInstallUrl: string | null;
  plan: {
    name: string | null;
    destination: string | null;
    type: string | null;
    dataMb: number | null;
    durationDays: number | null;
    call: number | null;
    sms: number | null;
    operatorName: string | null;
    speed: string | null;
    purchaseKind?: PlanPurchaseKind;
    topUp: boolean;
    /** Billion: ask this eSIM's recharge products (doitac-1410 #064). */
    topUpPerEsim?: boolean;
  };
  openReport: 'fault' | 'refund' | null;
  topups: {
    orderNumber: string;
    status: string;
    priceVnd: number;
    packageName: string | null;
    dataText: string | null;
    durationDays: number | null;
    isUnlimited: boolean;
    createdAt: string | null;
  }[];
};

/** A topup package for "Topup hộ khách", at the partner's price (#039). */
export type PartnerTopupPackage = {
  packageId: string;
  name: string;
  dataText: string | null;
  durationDays: number | null;
  isUnlimited: boolean;
  agentPriceVnd: number;
  retailPriceVnd: number;
  purchasable: boolean;
};

export type ReportEsimFaultPayload = {
  orderNumber: string;
  iccid: string;
  reason: string;
  /** "Báo lỗi" or "Yêu cầu hoàn tiền" (doitac-1410 #038). */
  kind?: 'fault' | 'refund';
  attachments?: string[];
};

export type PurchaseResult = {
  orderNumber: string;
  status: string;
  quantity: number;
  unitPriceVnd: number;
  totalVnd: number;
  listPriceVnd: number;
  marginVnd: number;
  esimCount: number;
  /** eSIM nhà cung cấp còn đang cấp, về sau qua webhook (doitac-1410 #006). */
  pendingEsims: number;
  /** eSIMs the supplier has not taken yet; the system asks again (doitac-0911 #001). */
  notReceivedEsims?: number;
};

/** An announcement from esim.vn, as this partner sees it (#079). */
export type MyNotification = {
  id: number;
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  /** normal | important | urgent (doitac-1410 #062). */
  priority?: string;
  isFeatured?: boolean;
};

export type MyNotificationList = {
  unreadCount: number;
  data: MyNotification[];
  /** "Nổi bật" ones for the top of the page, read or not (#062). */
  featured?: MyNotification[];
};

/** One month on "Quản lý eSIM" (doitac-3010 #028). */
export type EsimMonthFigures = { count: number; activated: number; idle: number; costVnd: number };

export type MyEsimSummary = { thisMonth: EsimMonthFigures; lastMonth: EsimMonthFigures };

/** One month on "Đơn hàng" (doitac-3010 #029). */
export type PurchaseMonthFigures = {
  orders: number;
  paidVnd: number;
  esims: number;
  refundedVnd: number;
};

export type MyPurchaseSummary = {
  thisMonth: PurchaseMonthFigures;
  lastMonth: PurchaseMonthFigures;
};
