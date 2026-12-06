/** Affiliate behind an order, and what it earned them (#095). */
export type OrderPartnerCommission = {
  partnerId: number;
  partnerName?: string | null;
  partnerStatus?: string | null;
  /** Referral link the buyer arrived through, when there was one. */
  linkCode?: string | null;
  commissionVnd: number;
  /** Share of the order value, derived by the API. */
  commissionPercent: number;
  status: string;
  /** Why a `rejected` commission earned nothing — a self-referral code (#041). */
  rejectionReason?: string | null;
  tierSnapshot?: string | null;
};
export type OrderUser = {
  id: number;
  email: string;
  provider?: string;
  socialId?: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string | null;
  photo?: { id: string; path: string } | null;
  role?: { id: number; name: string };
  status?: { id: number; name: string };
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
};

export type OrderDevice = {
  type: 'desktop' | 'mobile' | 'tablet' | null;
  browser: string | null;
  os: string | null;
};

export type Order = {
  id: number;
  userId: number;
  /** The buyer's tier and cashback rate when they ordered (vande #065). */
  membershipTierSnapshot?: string | null;
  cashbackPercentSnapshot?: number | null;
  /** The referrer's reward on this order, if a referral code was used. */
  referralReward?: {
    rewardVnd: number;
    status: string;
    referrerTierSnapshot: string | null;
  } | null;
  /** "Vị trí & IP" of the buyer (vande #058). */
  buyerIp?: string | null;
  buyerLocation?: string | null;
  /** "Nguồn truy cập" (vande-0411 #052). */
  trafficSource?: string | null;
  trafficDetail?: {
    referrer?: string | null;
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
    clickIds?: string[] | null;
    secFetchSite?: string | null;
    textFragment?: boolean | null;
  } | null;
  /** Storefront language at checkout; "en" read prices in $ (doitac-3010 #043). */
  checkoutLocale?: string | null;
  /** "payment $": an English ($) checkout still pending or failed (#043). */
  paymentUsdIssue?: boolean;
  /** eSIMs of this order the supplier has not taken (vande-0411 #010). */
  esimErrorCount?: number;
  /** Ordered in bulk from a file: mailed spaced out, or as a list (vande #057). */
  bulkMode?: 'email' | 'file' | null;
  bulkEmailIntervalSec?: number | null;
  /** eSIMs still to be asked for one by one, and when the last is due (vande-1411 #003). */
  pacedProvision?: { remaining: number; endsAt: string } | null;
  /** On a placed order: when its last eSIM is asked for (vande-1411 #003). */
  provisionEta?: string | null;
  user: OrderUser;
  userEmail?: string;
  orderNumber: string;
  /** Device the order was placed from; null for CMS and older orders (doitac-1410 #082). */
  device?: OrderDevice | null;
  status: string;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  paymentId: string;
  couponCode: string | null;
  referralCode?: string | null;
  /** Set when the order came through an affiliate (#095). */
  partnerCommission?: OrderPartnerCommission | null;
  /** Same device or network as another order for this partner (#036). */
  attributionWarning?: string | null;
  /** Every click and code weighed for the partner (doitac-3010 #022). */
  attributionTrace?: AttributionTrace | null;
  referralDiscountVndAmount?: number | null;
  discountAmount: number;
  vndPrice: number;
  vndCostPrice: number;
  couponDiscountVndAmount: number;
  walletSpentVndAmount: number | null;
  /** Cash paid — the same meaning on every kind of order. */
  payableVndPrice?: number | null;
  refundedAmountVnd?: number | null;
  cashbackAmountVnd: number | null;
  hasInvoice?: boolean;
  isInvoice?: boolean;
  itemCount?: number;
  totalQuantity?: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type OrderCoupon = {
  id: number;
  code: string;
  discountPercent: number;
  maxUsage: number;
  maxUsagePerUser: number;
  usageCount: number;
  /** In đồng (vande #027). */
  minOrderAmount: number;
  /** "percent" or "fixed" (a flat amount in đồng). */
  discountType?: 'percent' | 'fixed';
  discountAmount?: number | null;
  /** Cap on a percentage discount, in đồng. */
  maxDiscountAmount?: number | null;
  /** Public code anyone can use, or a private one (vande #027). */
  isPublic?: boolean;
  partnerId?: number | null;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type PlanLocationInfo = {
  type: 'DESTINATION' | 'REGION';
  locationCode: string | null;
  slug: string;
  title: string | null;
  titleVi: string | null;
  thumbnailUrl: string | null;
};

export type OrderItemPlan = {
  /** Topup / Addon / Không (vande-0411 #015). */
  purchaseKind?: 'topup' | 'addon' | 'none';
  id: number;
  name: string;
  slug: string;
  durationDays: number;
  dataMb: number;
  /** Call minutes / SMS included; both null on a data-only plan (#008). */
  call?: number | null;
  sms?: number | null;
  price: number;
  vndPrice: number;
  currency: string;
  speed: string;
  /** Throttled speed after the high-speed allowance runs out. */
  fupSpeed?: string | null;
  operatorName: string;
  countryCode: string;
  provider: string;
  locationInfo?: PlanLocationInfo | null;
  /**
   * Whether its eSIMs can be refunded (doitac-1410 #080): set by hand, else by
   * the rule. Refundable eSIMs are the roaming ones.
   */
  isRefundable?: boolean;
  /** Exit IP country the supplier states, "SG", "HK"… (doitac-1410 #081). */
  ipExport?: string | null;
  topUp?: boolean;
  /** For the order's product block (vande #024). */
  standardName?: string | null;
  providerPlanId?: string | null;
  type?: string | null;
  isAddOn?: boolean;
  isAbleMultidate?: boolean;
  isKyc?: boolean;
  /** When the days start counting, per supplier (vande-0411 #026). */
  validityStart?: import('@/lib/plan-validity-start').PlanValidityStart | null;
  dailyResetPolicy?: 'rolling_24h' | 'calendar_day' | null;
  /** Hours east of UTC, for a calendar-day reset. */
  dailyResetUtcOffset?: number | null;
};

export type OrderItemEsim = {
  /** Topups and add-ons that went through; refunded with the eSIM (vande-0411 #008). */
  paidTopups?: { orderId: number; orderNumber: string; vndPrice: number }[];
  /** What the eSIM list shows: sold / active / expired / refunded (vande #024). */
  lifecycleStatus?: string;
  id: number;
  orderItemId: number;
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
};

export type OrderItem = {
  id: number;
  planId: number;
  plan: OrderItemPlan;
  referralCode: string;
  orderRequestId: string;
  providerOrderId: string;
  providerOrderCode: string;
  /**
   * The supplier has not taken this line yet (vande #003): its last refusal,
   * how many tries, and when the system tries again (null = no more automatic
   * tries; use "Gọi lại API lấy eSIM" or refund).
   */
  provisioning?: {
    attempts: number;
    lastError: string | null;
    lastAttemptAt: string | null;
    nextAutoRetryAt: string | null;
    /** Why no more automatic tries will happen (vande-2011 #001). */
    stopReason?: 'unsure' | 'duplicate' | 'attempts' | 'window' | null;
  } | null;
  status: string;
  price: number;
  currency: string;
  quantity: number;
  /** Days the customer picked for a day pass; null for fixed plans (vande #006). */
  periodNum?: number | null;
  vndPrice: number;
  vndCostPrice: number;
  /** This line's share of the order discount, by price (#009). */
  discountShareVnd?: number;
  /** Line price after its discount share — what refunding it pays back. */
  netVndPrice?: number;
  esims: OrderItemEsim[];
  createdAt: string;
  updatedAt: string;
};

/** The eSIM a topup was applied to, for reconciling the result (#015). */
export type TopupTargetEsim = {
  id: number;
  iccid: string;
  status: string;
  provider: string | null;
  planName: string | null;
  dataUsed: string | null;
  dataTotal: string | null;
  expiresAt: string | null;
  activatedAt: string | null;
  originalOrderId: number | null;
  /** Shown and linked instead of the id (#021). */
  originalOrderNumber?: string | null;
};

/** A topup order in full; null on an ordinary order (#015). */
export type OrderTopupDetail = {
  targetIccid: string;
  provider: string | null;
  packageId: string | null;
  packageName: string | null;
  dataText: string | null;
  durationDays: number | null;
  isUnlimited: boolean;
  targetEsim: TopupTargetEsim | null;
};

export type AdminOrderInvoice = {
  id: string;
  status: InvoiceStatus;
  companyName: string;
  taxCode: string;
  address: string;
  invoicePhone: string;
  invoiceEmail: string;
  /** "Số hóa đơn VAT" (doitac-3010 #044). */
  invoiceNumber?: string | null;
  /** `company` — with company details; `consumer` — to the buyer (#044). */
  buyerType?: 'company' | 'consumer';
  createdAt: string;
  updatedAt: string;
};

/** An order's money before and after its refunds (#009, test round 4). */
export type OrderAfterRefund = {
  originalOrderValueVnd: number;
  orderValueVnd: number;
  originalVndCostPrice: number;
  vndCostPrice: number;
  originalTotalAmount: number;
  totalAmount: number;
  refundedVnd: number;
  refundedToWalletVnd: number;
  refundedDirectVnd: number;
  originalCashbackVnd: number;
  cashbackVnd: number;
  originalCommissionVnd?: number | null;
  commissionVnd?: number | null;
};

export type OrderDetail = Order & {
  afterRefund?: OrderAfterRefund;
  /** Admin notes, newest first (doitac-1410 #067). */
  notes?: OrderNote[];
  /** Every refund with its reason and admin note (doitac-1410 #067). */
  refunds?: OrderRefundRecord[];
  coupon: OrderCoupon | null;
  items: OrderItem[];
  invoice: AdminOrderInvoice | null;
  orderType?: string;
  /** Present only on a topup order (#015). */
  topup?: OrderTopupDetail | null;
};

export type OrderFilters = {
  page?: number;
  limit?: number;
  filters?: string;
  sort?: string;
};

export type OrdersResponse = {
  data: Order[];
  hasNextPage: boolean;
  totalCount: number;
};

// Refund types
export type RefundMode = 'wallet' | 'direct_bank' | 'partner_wallet';

export type RefundOrderRequest = {
  mode: RefundMode;
  amountVnd: number;
  reason?: string;
  adminNote?: string;
  /**
   * Refund only these order items. Omit to refund the whole order.
   * Only the selected items are cancelled with their supplier.
   */
  orderItemIds?: number[];
  /**
   * Refund single eSIMs (ICCIDs) of a line bought in several copies (#008,
   * test round 4). Each counts at its line's unit price.
   */
  esimIds?: number[];
  /** Also ask Airalo to refund its eSIMs, for this reason (doitac-1410 #079). */
  airaloRefundReason?: string;
  airaloRefundNotes?: string;
};

export type OrderRefundResponse = {
  /** Suppliers that refused to cancel the refunded eSIMs (v3 #002). */
  supplierWarnings?: string[];
  /** Refund requests sent to suppliers, e.g. Airalo (doitac-1410 #079). */
  supplierRequests?: string[];
  id: number;
  orderId: number;
  userId: number;
  mode: RefundMode;
  amountVnd: number;
  status: 'completed' | 'cancelled';
  reason: string | null;
  adminNote: string | null;
  walletTransactionId: number | null;
  createdByAdminId: number;
  createdAt: string;
};

// Resend eSIM email
export type ResendEsimEmailSkipReason =
  | 'buyer-has-no-email'
  | 'no-order-items'
  | 'no-esims-provisioned-yet'
  // Every eSIM of the order was refunded (doitac-3010 #005).
  | 'all-esims-refunded';

export type ResendEsimEmailResponse = {
  sent: number;
  skippedReason?: ResendEsimEmailSkipReason | null;
};

// Invoice
export type InvoiceStatus = 'PENDING' | 'ISSUED' | 'FAILED';

export type CreateInvoiceForOrderPayload = {
  companyName: string;
  taxCode: string;
  address: string;
  invoicePhone: string;
  invoiceEmail: string;
};

export type Invoice = {
  id: string;
  status: InvoiceStatus;
  companyName: string;
  taxCode: string;
  address: string;
  invoicePhone: string;
  invoiceEmail: string;
  orderId: number;
  order?: Order;
  createdAt: string;
  updatedAt: string;
};

// Manual order
export type SubmitManualOrderPayload = {
  email: string;
  /** Used only when the email has no account yet — the backend creates one (#041). */
  customerName?: string;
  packageCode?: string;
  slug?: string;
  quantity?: number;
  /** Several plans at once, each with its quantity (#031). */
  items?: { packageCode: string; slug: string; quantity: number; periodNum?: number }[];
  /** Seconds between two eSIMs from the second kind on (vande-1411 #003). */
  pacingMinSec?: number;
  pacingMaxSec?: number;
  /** A voucher the customer is owed (vande-0612 #004). */
  couponCode?: string;
};

/** An order file read for "Đặt đơn hộ khách", each row with its plan (doitac-1410 #084). */
export type ManualOrderFilePreview = {
  lines: {
    row: number;
    slug: string;
    quantity: number;
    /** Days of a day pass; null for any other plan (vande-0411 #010). */
    days?: number | null;
    /** "Email nhận QR" — only read for a bulk order (vande #057). */
    email?: string | null;
    plan: { id: number; slug: string; packageCode: string; label: string } | null;
    error: string | null;
  }[];
  errorCount: number;
};

/** What "Đặt eSIM hàng loạt" placed (vande #057). */
export type BulkOrderResult = {
  batch: string;
  mode: 'email' | 'file';
  orders: { id: number; orderNumber: string; email: string; esims: number }[];
  /** Seconds between two eSIMs, and when the last is asked for (vande-1411 #003). */
  pacing: { minSec: number; maxSec: number };
  provisionEta: string | null;
};

/** "Ghi chú" an admin keeps on an order (doitac-1410 #067). */
export type OrderNote = { id: number; body: string; createdAt: string; by: string };

/** One refund of an order, with what the admin wrote (doitac-1410 #067). */
export type OrderRefundRecord = {
  id: number;
  createdAt: string;
  /** wallet | direct_bank */
  mode: string;
  amountVnd: number;
  esimCount: number | null;
  reason: string | null;
  adminNote: string | null;
  by: string | null;
};

/** How an order's partner was chosen (doitac-3010 #022). */
export type AttributionTrace = {
  rule: string;
  candidates: {
    source: string;
    partnerId: number | null;
    linkId: number | null;
    code?: string | null;
    isPublic?: boolean;
    clickId?: string | null;
    clickedAt?: string | null;
    confirmed?: boolean;
    botScore?: number;
    outcome: 'won' | 'lost' | 'rejected' | 'considered';
    note?: string;
  }[];
};
