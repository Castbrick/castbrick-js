# Changelog

## 0.5.0 — 2026-12-17

Additive release — no breaking changes. Existing code keeps working unchanged.

### New Features
- **`cb.senders`** — new resource to request and track Sender IDs by API (e.g. resellers
  requesting senders for their clients): `list`, `get`, `create` (optional `partnerClientId`),
  `update`, `delete`, `uploadDocument` (Blob/File or raw bytes; PDF/PNG/JPEG),
  `listDocuments`, `downloadDocument`, `deleteDocument`.
- **Webhook types** — `WebhookEventName` now includes `SenderApproved` and `SenderRejected`;
  new payload type `SenderReviewedPayload`.
- New sender types: `SmsSender`, `SmsSenderStatus`, `CreateSmsSenderRequest`,
  `UpdateSmsSenderRequest`, `SenderDocument`, `SenderDocumentFile`.
- `CastBrickClient.getRaw()` — internal helper for binary downloads.
- `cb.partner.assignSender` is unchanged.

---

## 0.4.0 — 2026-12-10

Additive release — no breaking changes. Existing code keeps working unchanged.

### New Features
- **`cb.live`** — new resource for live interactions (polls, votes, word clouds, audience Q&A, quizzes):
  `listSessions`, `createSession`, `getSession`, `updateSession`, `deleteSession`,
  `startSession`, `endSession`, `getResults`, `createActivity`, `updateActivity`,
  `deleteActivity`, `openActivity`, `closeActivity`, `approveResponse`, `rejectResponse`,
  `setWordHidden`.
- **Webhook types** — `WebhookEventName` now includes `LiveSessionStarted`, `LiveSessionEnded`
  and `LiveActivityClosed`; new payload types `LiveSessionStartedPayload`,
  `LiveActivityClosedPayload`, `LiveSessionEndedPayload`.
- New live types: `LiveSession`, `LiveSessionListItem`, `LiveActivity`, `LiveOption`,
  `SaveLiveSessionRequest`, `SaveLiveActivityRequest`, `LiveSessionResults`,
  `LiveActivityResults`, `LiveLeaderboardEntry`, and related.

---

## 0.3.0 — 2026-12-07

Additive release — no breaking changes. Existing code keeps working unchanged.

### New Features
- **`cb.partner`** — new resource for partner (reseller) accounts:
  `listClients`, `getClient`, `createClient`, `updateClient`, `deleteClient`,
  `suspendClient`, `resumeClient`, `allocate`, `createClientKey`, `revokeClientKey`,
  `enablePortal`, `disablePortal`, `getStatement` (JSON), `importClients` (CSV upload),
  `assignKey`, `assignSender`.
- **`sms.list()`** — new optional `partnerClientId` filter in `SmsListParams`.
- **Webhook types** — new `WebhookEventName` (includes `PartnerClientLimitReached`),
  `WebhookEnvelope<T>`, `SmsWebhookPayload` (with optional `partnerClientId`) and
  `PartnerClientLimitReachedPayload`. `Webhook.eventType` stays `string`.
- New partner types: `PartnerClient`, `PartnerClientsReport`, `PartnerClientDetail`,
  `SavePartnerClientRequest`, `PartnerClientStatement`, `PartnerClientImportResult`, and related.
- `CastBrickClient.postForm()` — internal helper for multipart uploads.

---

## 0.1.3 — 2026-06-01

### Bug Fixes
- **`sms.cancelScheduled()`** — fixed endpoint from `POST /sms/cancel-scheduled` to `DELETE /sms/{id}` (was completely broken)
- **`contacts.createList()`** — now correctly returns `Promise<string>` (the new list ID) instead of trying to deserialize a `ContactList` object
- **`contacts.create()`** — removed unsupported `emails` field from `CreateContactRequest`; API only accepts `phoneNumbers`

### New Features
- **`sms.send()`** — added `fallback?: boolean` to `SendSmsRequest` to control sender ID fallback behaviour
- **`sms.list()`** — signature changed to accept a `SmsListParams` object with optional `status`, `phone`, `from` and `to` filters
- **`SmsListParams`** — new exported type for `sms.list()` parameters

### Breaking Changes
- `sms.list(page, pageSize)` → `sms.list({ page, pageSize, status?, phone?, from?, to? })`
- `contacts.create({ emails?, phoneNumbers? })` → `contacts.create({ phoneNumbers? })`

---

## 0.1.2

- Initial release.
