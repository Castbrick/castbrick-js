export type ApiKeyPermission = "Sms" | "Full";

export interface CastBrickOptions {
  /** Your CastBrick API key */
  apiKey: string;
  /** Override the API base URL (defaults to https://api.castbrick.co) */
  baseUrl?: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// ─── SMS ────────────────────────────────────────────────────────────────────

export interface SendSmsRequest {
  /** Array of E.164 phone numbers, e.g. ["+244923000000"] */
  recipients: string[];
  /** Message content (max 1600 chars) */
  content: string;
  /** Optional SMS sender ID */
  senderId?: string;
  /** Schedule the message for future delivery (ISO 8601) */
  scheduledAt?: string;
  /** Send to all contacts in this list instead of/in addition to `recipients` */
  contactListId?: string;
  /**
   * Whether to fall back to the CastBrick default sender when the chosen
   * sender ID is unavailable. Defaults to true.
   */
  fallback?: boolean;
}

export interface SendSmsResponse {
  messageId: string;
  status: "queued" | "scheduled";
  recipientCount: number;
  error: string | null;
  timestamp: string;
}

export interface SmsMessage {
  id: string;
  contactName: string | null;
  recipientPhone: string;
  message: string;
  campaignName: string | null;
  campaignId: string | null;
  senderId: string | null;
  status: string;
  errorMessage: string | null;
  retryCount: number;
  scheduledAt: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  /** Partner accounts: the partner client this message was sent for (absent/null otherwise). */
  partnerClientId?: string | null;
}

export interface SmsListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  phone?: string;
  from?: string;
  to?: string;
  /** Partner accounts: only messages sent on behalf of this partner client (ID). */
  partnerClientId?: string;
}

// ─── Contacts ───────────────────────────────────────────────────────────────

export interface Contact {
  id: string;
  name: string | null;
  phoneNumber: string | null;
  email: string | null;
  tenantId: string;
  createdAt: string;
}

export interface CreateContactRequest {
  /** One or more phone numbers (comma/newline separated) */
  phoneNumbers?: string;
}

// ─── Contact Lists ───────────────────────────────────────────────────────────

export interface ContactList {
  id: string;
  name: string;
  tenantId: string;
  contactCount: number;
  createdAt: string;
}

// ─── Broadcasts ──────────────────────────────────────────────────────────────

export interface Broadcast {
  id: string;
  name: string;
  status: string;
  message: string;
  senderId: string | null;
  contactListId: string | null;
  scheduledAt: string | null;
  createdAt: string;
}

export interface CreateBroadcastRequest {
  name: string;
  message: string;
  contactListId?: string;
  senderId?: string;
}

export interface UpdateBroadcastRequest {
  name: string;
  message: string;
  contactListId?: string;
  senderId?: string;
  scheduleAt?: string;
}

// ─── Push ────────────────────────────────────────────────────────────────────

export interface IssuePushTokenRequest {
  channels: string[];
  userId?: string;
  ttlSeconds?: number;
}

export interface IssuePushTokenResponse {
  token: string;
  expiresAt: string;
  channels: string[];
}

export interface PublishEventRequest {
  channel: string;
  event: string;
  data: unknown;
}

export interface PublishEventResponse {
  messageId: string;
  delivered: number;
  creditsUsed: number;
}

export interface PushEvent {
  channel: string;
  event: string;
  data: unknown;
  timestamp: string;
}

export type PushEventHandler = (event: PushEvent) => void;

export type PushClientStatus = "connecting" | "connected" | "disconnected" | "error";

export interface SendPushTarget {
  subscriptionIds?: string[];
  externalUserIds?: string[];
  tags?: Record<string, string>;
  all?: boolean;
}

export interface SendPushRequest {
  appId: string;
  title: string;
  body: string;
  iconUrl?: string;
  imageUrl?: string;
  actionUrl?: string;
  data?: Record<string, unknown>;
  target?: SendPushTarget;
}

export interface SendPushResponse {
  notificationId: string;
  targetedCount: number;
  deliveredCount: number;
  failedCount: number;
  freePushesRemaining: number;
  creditsDeducted: number;
}

export interface PushApp {
  id: string;
  appId: string;
  name: string;
  vapidPublicKey: string;
  hasApns: boolean;
  hasFcm: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface CreatePushAppRequest {
  name: string;
  appId?: string;
}

export interface UpdatePushAppCredentialsRequest {
  apnsKeyId?: string;
  apnsTeamId?: string;
  apnsBundleId?: string;
  apnsPrivateKey?: string;
  fcmServiceAccountJson?: string;
}

export interface PushSubscriptionItem {
  id: string;
  platform: string;
  externalUserId: string | null;
  tagsJson: string;
  browser: string | null;
  os: string | null;
  deviceType: string;
  isActive: boolean;
  lastActiveAt: string;
  createdAt: string;
}

export interface PushNotificationItem {
  id: string;
  title: string;
  body: string;
  iconUrl: string | null;
  imageUrl: string | null;
  actionUrl: string | null;
  totalTargeted: number;
  totalDelivered: number;
  totalFailed: number;
  totalClicked: number;
  creditsDeducted: number;
  status: string;
  sentAt: string | null;
  createdAt: string;
}

export interface PushUsage {
  freeUsed: number;
  freeLimit: number;
  paidUsed: number;
  creditsDeducted: number;
  freeRemaining: number;
}

export interface PublicPushConfig {
  appId: string;
  vapidPublicKey: string;
}

export interface SubscribeWebPushOptions {
  appId: string;
  apiBaseUrl?: string;
  workerUrl?: string;
  externalUserId?: string;
  tags?: Record<string, string>;
}

export interface SubscribeWebPushResult {
  success: boolean;
  subscriptionId?: string;
  error?: string;
}

// ─── Templates ───────────────────────────────────────────────────────────────

export interface Template {
  id: string;
  name: string;
  content: string;
  subject?: string;
  createdAt: string;
}

export interface CreateTemplateRequest {
  name: string;
  content: string;
  subject?: string;
}

export interface UpdateTemplateRequest {
  name: string;
  content: string;
  subject?: string;
}

// ─── Webhooks ────────────────────────────────────────────────────────────────

export interface Webhook {
  id: string;
  endpoint: string;
  eventType: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateWebhookRequest {
  endpoint: string;
  eventType: string;
}

export interface WebhookLog {
  id: string;
  webhookId: string;
  eventType: string;
  statusCode: number;
  attempt: number;
  deliveredAt: string;
}

// ─── Segments ────────────────────────────────────────────────────────────────

export interface Segment {
  id: string;
  name: string;
  description?: string;
  rulesOperator?: "AND" | "OR";
  contactCount: number;
  createdAt: string;
}

export interface CreateSegmentRequest {
  name: string;
  description?: string;
  rulesOperator?: "AND" | "OR";
  rules?: string;
}

export interface UpdateSegmentRequest {
  name: string;
  description?: string;
  rulesOperator?: "AND" | "OR";
  rules?: string;
}

// ─── Billing ─────────────────────────────────────────────────────────────────

export interface BillingBalance {
  balance: number;
  lowBalanceThreshold: number;
  alertEmail: string;
  lastAlertSentAt: string | null;
}

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  price: number;
  currency: string;
  pricePerSms: number;
}

export interface InitiatePaymentRequest {
  packageId: string;
  provider: "Stripe";
  method: "Card";
  currency: string;
  returnUrl: string;
  cancelUrl: string;
  successUrl: string;
  failureUrl: string;
}

export interface InitiatePaymentResponse {
  paymentUrl: string;
  providerRef: string;
  paymentId: string;
}

export interface PaymentInfo {
  id: string;
  amount: number;
  currency: string;
  status: string;
  providerRef: string;
  creditsGranted: number;
  createdAt: string;
}

export interface CreditLedgerEntry {
  id: string;
  amount: number;
  type: string;
  description: string;
  createdAt: string;
}


// ─── Webhook payloads ────────────────────────────────────────────────────────

/**
 * Event names delivered in the `event` field of the webhook envelope.
 * Informational only — `Webhook.eventType` / `CreateWebhookRequest.eventType` remain plain `string`.
 */
export type WebhookEventName =
  | "SmsSent"
  | "SmsDelivered"
  | "SmsFailed"
  | "ContactCreated"
  | "ContactUpdated"
  | "ContactDeleted"
  | "CampaignCreated"
  | "CampaignUpdated"
  | "CampaignDeleted"
  | "InboundMessage"
  | "DeliveryReceipt"
  | "OptOut"
  | "LowBalance"
  | "WhatsAppSent"
  | "WhatsAppDelivered"
  | "WhatsAppFailed"
  | "WhatsAppRead"
  | "WhatsAppReceived"
  | "PartnerClientLimitReached"
  | "LiveSessionStarted"
  | "LiveSessionEnded"
  | "LiveActivityClosed"
  | "SenderApproved"
  | "SenderRejected";

/** Envelope POSTed to your webhook endpoint. */
export interface WebhookEnvelope<T = unknown> {
  event: WebhookEventName | (string & {});
  timestamp: string;
  data: T;
}

/** `data` of SMS webhook events (SmsSent, SmsDelivered, SmsFailed, DeliveryReceipt). */
export interface SmsWebhookPayload {
  messageId: string;
  to: string;
  sentAt?: string | null;
  deliveredAt?: string | null;
  status?: string;
  error?: string | null;
  /**
   * Partner accounts: present only when the message was sent on behalf of a
   * partner client. Absent (not null) for everyone else.
   */
  partnerClientId?: string;
}

/** `data` of the `PartnerClientLimitReached` webhook event. */
export interface PartnerClientLimitReachedPayload {
  partnerClientId: string;
  name: string;
  reason: "monthly_limit" | "allocation_exhausted";
  /** SMS used this month (null when reason is "allocation_exhausted"). */
  used: number | null;
  /** Monthly limit (null when reason is "allocation_exhausted"). */
  limit: number | null;
  /** Month in `yyyy-MM` (Angola time). */
  period: string;
}

/**
 * `data` of the `SenderApproved` and `SenderRejected` webhook events, fired when
 * CastBrick reviews a Sender ID request.
 */
export interface SenderReviewedPayload {
  /** Sender record id (use with `senders.get(id)`). */
  id: string;
  /** The Sender ID text, e.g. `"LOJASOL"`. */
  senderId: string;
  status: SmsSenderStatus | (string & {});
  /** Reason given on rejection; `null` when approved. */
  rejectionReason: string | null;
  /** Partner client the sender belongs to, if any. */
  partnerClientId: string | null;
  reviewedAt: string | null;
}

// ─── Sender IDs ──────────────────────────────────────────────────────────────

/** Review state of a Sender ID request. */
export type SmsSenderStatus = "Pending" | "Approved" | "Rejected";

/** A Sender ID of the account (and the state of its request). */
export interface SmsSender {
  id: string;
  /** The Sender ID text shown to recipients, e.g. `"LOJASOL"`. */
  senderId: string;
  description: string | null;
  status: SmsSenderStatus | (string & {});
  isDefault: boolean;
  createdAt: string;
  /** Partner accounts: the client this sender belongs to, if any. */
  partnerClientId: string | null;
  partnerClientName: string | null;
  /** Set when the request was rejected. */
  rejectionReason: string | null;
  /** When CastBrick last reviewed the request. */
  reviewedAt: string | null;
}

/**
 * Request a new Sender ID. `senderId` must be 1–11 characters (letters, digits,
 * space, `.`, `-`, `&`) with at least one letter, or 3–15 digits.
 */
export interface CreateSmsSenderRequest {
  senderId: string;
  /** What the sender is for — helps the review. */
  description?: string;
  /** Partner accounts: request the sender on behalf of one of your clients. */
  partnerClientId?: string;
}

/** Update a Sender ID. Renaming it sends the request back to `Pending`. */
export interface UpdateSmsSenderRequest {
  senderId: string;
  description?: string;
  isDefault: boolean;
}

/** A supporting document attached to a Sender ID request. */
export interface SenderDocument {
  id: string;
  fileName: string;
  contentType: string;
  /** Size in bytes. */
  size: number;
  uploadedAt: string;
}

/** A downloaded sender document. */
export interface SenderDocumentFile {
  content: Blob;
  contentType: string;
  /** File name from `Content-Disposition`, when the server sends one. */
  fileName: string | null;
}

// ─── Partner accounts ────────────────────────────────────────────────────────

export interface PartnerClient {
  id: string;
  name: string;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  createdAt: string;
  /** null = no monthly limit */
  monthlySmsLimit: number | null;
  usedThisMonth: number;
  sent: number;
  delivered: number;
  failed: number;
  cost: number;
  keys: number;
  senders: number;
  lastSentAt: string | null;
  verificationsSent: number;
  suspendedAt: string | null;
  usesAllocation: boolean;
  allocationBalance: number | null;
  resalePricePerSms: number | null;
}

export interface PartnerClientsTotals {
  clients: number;
  sent: number;
  delivered: number;
  failed: number;
  cost: number;
  atLimit: number;
}

export interface PartnerClientsReport {
  from: string;
  to: string;
  totals: PartnerClientsTotals;
  items: PartnerClient[];
}

export interface PartnerClientListParams {
  /** Period start (ISO 8601). Defaults to the start of the current month (Angola time). */
  from?: string;
  /** Period end, exclusive (ISO 8601). */
  to?: string;
  search?: string;
}

export interface PartnerClientKey {
  id: string;
  name: string;
  /** Masked key */
  key: string;
  permission: string;
  isActive: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface PartnerClientSender {
  id: string;
  senderId: string;
  status: string;
  isDefault: boolean;
}

export interface PartnerClientMonth {
  /** `yyyy-MM` */
  period: string;
  sent: number;
  delivered: number;
  failed: number;
  cost: number;
  amountKz: number | null;
  verificationsSent: number;
  resaleAmountKz: number | null;
  marginKz: number | null;
}

export interface PartnerClientAllocation {
  id: string;
  amount: number;
  note: string | null;
  createdAt: string;
}

export interface PartnerClientDetail {
  id: string;
  name: string;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  createdAt: string;
  monthlySmsLimit: number | null;
  usedThisMonth: number;
  lastSentAt: string | null;
  unitPriceKz: number | null;
  keys: PartnerClientKey[];
  senders: PartnerClientSender[];
  months: PartnerClientMonth[];
  suspendedAt: string | null;
  suspendedReason: string | null;
  resalePricePerSms: number | null;
  usesAllocation: boolean;
  allocatedTotal: number | null;
  allocationBalance: number | null;
  allocations: PartnerClientAllocation[] | null;
  notifyContact: boolean;
  portalToken: string | null;
}

/**
 * Body for `partner.createClient` / `partner.updateClient`.
 *
 * Note: on update, `contactName`, `contactEmail`, `contactPhone`, `notes` and
 * `monthlySmsLimit` are replaced (omitted = cleared / no limit). Only
 * `resalePricePerSms`, `usesAllocation` and `notifyContact` keep their current
 * value when omitted.
 */
export interface SavePartnerClientRequest {
  name: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
  /** null/omitted = no monthly limit */
  monthlySmsLimit?: number | null;
  resalePricePerSms?: number | null;
  usesAllocation?: boolean | null;
  notifyContact?: boolean | null;
  /** Set to true to remove the resale price. */
  clearResalePrice?: boolean;
}

export interface CreatePartnerClientResponse {
  id: string;
}

export interface PartnerClientAllocationResponse {
  /** Allocated SMS balance after the change */
  balance: number;
}

export interface CreatedPartnerClientKey {
  id: string;
  name: string;
  /** Full key — returned only once. */
  key: string;
}

export interface PartnerClientPortalResponse {
  /** Token for the read-only client portal (`/public/partner-portal/{token}`). */
  token: string;
}

export interface PartnerClientImportError {
  line: number;
  message: string;
}

export interface PartnerClientImportResult {
  created: number;
  skipped: number;
  errors: PartnerClientImportError[];
}

export interface PartnerStatementDay {
  date: string;
  sms: number;
  verificationsSent: number;
}

export interface PartnerStatementSender {
  senderId: string;
  sms: number;
}

export interface PartnerClientStatement {
  partnerName: string;
  partnerLogoUrl: string | null;
  clientId: string;
  clientName: string;
  contactName: string | null;
  contactEmail: string | null;
  /** `yyyy-MM` */
  period: string;
  sent: number;
  delivered: number;
  failed: number;
  verificationsSent: number;
  /** SMS that count (sent and not failed + verification codes). */
  billable: number;
  resalePricePerSms: number | null;
  resaleAmountKz: number | null;
  days: PartnerStatementDay[];
  senders: PartnerStatementSender[];
}

// ─── Live interactions ───────────────────────────────────────────────────────

/** Activity types. Poll/Vote/Quiz need 2–20 options; a Quiz needs exactly one correct option. */
export type LiveActivityType = "Poll" | "Vote" | "WordCloud" | "QnA" | "Quiz";
export type LiveSessionStatus = "Draft" | "Live" | "Ended";
export type LiveActivityStatus = "Pending" | "Open" | "Closed";
export type LiveResponseStatus = "Accepted" | "PendingModeration" | "Approved" | "Rejected";

export interface LiveSessionListParams {
  page?: number;
  pageSize?: number;
  /** Matches the session title */
  search?: string;
}

export interface LiveSessionListItem {
  id: string;
  title: string;
  keyword: string | null;
  /** Public code — participants join at `https://castbrick.co/e/{code}` */
  code: string;
  status: LiveSessionStatus | (string & {});
  channels: string[];
  activities: number;
  participants: number;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
}

export interface SaveLiveSessionRequest {
  title: string;
  /** Reserved for SMS voting, which is not available yet — leave empty. */
  keyword?: string | null;
  /** Participation channels. Currently only `"Web"` (the default). */
  channels?: string[];
  /** Show counts/percentages on the participant page (default true). */
  showResultsToAudience?: boolean;
}

export interface CreateLiveResponse {
  id: string;
}

export interface LiveOption {
  id: string;
  /** A, B, C… */
  key: string;
  label: string;
  order: number;
  isCorrect: boolean;
}

export interface LiveActivity {
  id: string;
  type: LiveActivityType | (string & {});
  title: string;
  order: number;
  status: LiveActivityStatus | (string & {});
  allowMultiple: boolean;
  maxChoices: number;
  allowChange: boolean;
  channels: string[];
  openedAt: string | null;
  closedAt: string | null;
  options: LiveOption[];
}

export interface LiveSession {
  id: string;
  title: string;
  keyword: string | null;
  shortCode: string;
  /** Public code — participants join at `https://castbrick.co/e/{code}` */
  code: string;
  /** Secret token for the presenter screen `https://castbrick.co/present/{presenterToken}`. Treat it like a secret. */
  presenterToken: string;
  status: LiveSessionStatus | (string & {});
  channels: string[];
  currentActivityId: string | null;
  showResultsToAudience: boolean;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  participants: number;
  responses: number;
  activities: LiveActivity[];
}

export interface LiveOptionInput {
  label: string;
  /** Quiz only: mark exactly one option as correct. */
  isCorrect?: boolean;
}

export interface SaveLiveActivityRequest {
  type: LiveActivityType;
  title: string;
  /** Required for Poll, Vote and Quiz (2–20 options). */
  options?: LiveOptionInput[];
  /** Poll only: allow selecting several options. */
  allowMultiple?: boolean;
  /** Poll with `allowMultiple`: maximum options per participant. */
  maxChoices?: number;
  /** Poll only: allow participants to change their vote (default true). */
  allowChange?: boolean;
}

export interface LiveOptionResult {
  id: string;
  key: string;
  label: string;
  count: number;
  percent: number;
  isCorrect: boolean;
}

export interface LiveWordResult {
  text: string;
  count: number;
}

export interface LiveTextResult {
  /** Response ID — use it with `live.approve()` / `live.reject()`. */
  id: string;
  text: string;
  status: LiveResponseStatus | (string & {});
  channel: string;
  createdAt: string;
}

export interface LiveActivityResults {
  id: string;
  type: LiveActivityType | (string & {});
  title: string;
  status: LiveActivityStatus | (string & {});
  participants: number;
  responses: number;
  options: LiveOptionResult[];
  words: LiveWordResult[];
  texts: LiveTextResult[];
}

export interface LiveLeaderboardEntry {
  rank: number;
  name: string;
  correct: number;
  answered: number;
}

export interface LiveSessionResults {
  sessionId: string;
  status: LiveSessionStatus | (string & {});
  currentActivityId: string | null;
  participants: number;
  activities: LiveActivityResults[];
  /** Present only when the session has quiz activities. */
  leaderboard?: LiveLeaderboardEntry[] | null;
}

export interface LiveWordModerationResponse {
  /** Number of responses updated */
  updated: number;
}

/** `data` of the `LiveSessionStarted` webhook event. */
export interface LiveSessionStartedPayload {
  sessionId: string;
  title: string;
  code: string;
  startedAt: string | null;
}

/** `data` of the `LiveActivityClosed` webhook event. */
export interface LiveActivityClosedPayload {
  sessionId: string;
  title: string;
  code: string;
  activity: LiveActivityResults | null;
}

/** `data` of the `LiveSessionEnded` webhook event. */
export interface LiveSessionEndedPayload {
  sessionId: string;
  title: string;
  code: string;
  startedAt: string | null;
  endedAt: string | null;
  results: LiveSessionResults;
}
