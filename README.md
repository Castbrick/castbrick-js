# castbrick-js

Official JavaScript/TypeScript SDK for the [CastBrick](https://castbrick.co) API.

## Installation

```bash
npm install castbrick-js
```

## Requirements

- Node.js 18+ (uses native `fetch`)
- Any modern browser, Next.js, SvelteKit, or Vite project

## Quick Start

```ts
import { CastBrick } from "castbrick-js";

const cb = new CastBrick({ apiKey: "your_api_key_here" });

// Send an SMS
await cb.sms.send({
  recipients: ["+244923000000"],
  content: "Hello from CastBrick!",
});
```

Get your API key from the [CastBrick dashboard](https://castbrick.co/apikeys).

---

## SMS

### Send an SMS

```ts
const result = await cb.sms.send({
  recipients: ["+244923000000", "+244912000000"],
  content: "Your verification code is 1234",
  senderId: "MyApp",                   // optional — your approved Sender ID
  scheduledAt: "2026-04-01T10:00:00Z", // optional — schedule for later
  fallback: true,                      // optional — fall back to CastBrick sender if senderId unavailable
});

console.log(result.messageId, result.recipientCount);
```

### Send to a Contact List

```ts
await cb.sms.send({
  recipients: [],
  content: "Promo: 50% off this weekend!",
  contactListId: "list-uuid-here",
});
```

### List messages

```ts
// Simple
const { items, totalCount } = await cb.sms.list();

// With filters
const { items } = await cb.sms.list({
  page: 1,
  pageSize: 20,
  status: "delivered",       // pending | sent | delivered | failed | scheduled
  phone: "+244923000000",
  from: "2026-01-01T00:00:00Z",
  to: "2026-06-01T00:00:00Z",
  partnerClientId: "…",      // partner accounts only: messages of one client
});
```

### Cancel a scheduled SMS

```ts
await cb.sms.cancelScheduled("message-id");
```

---

## Contacts

### List contacts

```ts
const { items } = await cb.contacts.list(1, 20, "search term");
```

### Create contacts

```ts
// Comma or newline-separated phone numbers
await cb.contacts.create({
  phoneNumbers: "+244923000000\n+244912000000",
});
```

### Delete a contact

```ts
await cb.contacts.delete("contact-id");
```

### Contact Lists

```ts
// List all contact lists
const { items } = await cb.contacts.listLists();

// Create a list — returns the new list ID
const listId = await cb.contacts.createList("VIP Customers");

// Add / remove a contact from a list
await cb.contacts.addToList(listId, "contact-id");
await cb.contacts.removeFromList(listId, "contact-id");
```

---

## Broadcasts

### Create and send a broadcast

```ts
const id = await cb.broadcasts.create({
  name: "Weekend Promo",
  message: "50% off this weekend!",
  contactListId: "list-uuid-here", // optional
  senderId: "MyApp",               // optional
});

await cb.broadcasts.send(id);
```

### Schedule a broadcast

```ts
await cb.broadcasts.update(id, {
  name: "Weekend Promo",
  message: "50% off this weekend!",
  scheduleAt: "2026-04-05T08:00:00Z",
});

await cb.broadcasts.send(id);
```

### Other broadcast operations

```ts
await cb.broadcasts.cancel(id);
await cb.broadcasts.duplicate(id);
await cb.broadcasts.delete(id);

const { items } = await cb.broadcasts.list();
const broadcast = await cb.broadcasts.get(id);
```

---

## Push & Realtime API

CastBrick Push & Realtime API lets you deliver Web & Mobile push notifications and stream realtime events via SSE channels.

### Server-side: issue token + publish

```ts
// Issue a short-lived channel token for the client
const { token } = await cb.push.issueToken({
  channels: ["orders", "user-42"],
  userId: "user-123",   // optional
  ttlSeconds: 3600,     // optional, default 3600
});

// Publish an event to a channel
const result = await cb.push.publish({
  channel: "orders",
  event: "order.created",
  data: { orderId: "abc123", total: 5000 },
});

console.log(result.delivered, result.creditsUsed);
```

### Browser-side: subscribe to channels

```ts
import { CastBrickPushClient } from "castbrick-js";

// token comes from your backend (via the issueToken call above)
const push = new CastBrickPushClient(token, {
  onConnected: (channels) => console.log("connected to", channels),
  onStatusChange: (status) => console.log("status:", status),
});

// Listen to events on a specific channel
const unsubscribe = push.on("orders", (event) => {
  console.log(event.event, event.data); // "order.created" { orderId: "abc123" }
});

// Later
unsubscribe();       // stop receiving events on this channel
push.disconnect();   // close the SSE connection
```

---

## Push Notifications (Web & Mobile)

Better than OneSignal: **unlimited free subscribers**, **5,000 free pushes every month**, with zero manual Service Worker configuration.

### Client-side (Browser / Web Push): Zero-Config Subscription

One line handles browser permission, service worker registration, and device subscription:

```ts
import { CastBrickWebPush } from "castbrick-js";

const result = await CastBrickWebPush.subscribe({
  appId: "app_7a8b9c",
  externalUserId: "user_42",        // optional
  tags: { plan: "pro", lang: "pt" }  // optional
});

if (result.success) {
  console.log("Subscribed device ID:", result.subscriptionId);
}
```

### Server-side: Send Push Notifications

```ts
const response = await cb.push.send({
  appId: "app_7a8b9c",
  title: "Flash Sale 🚀",
  body: "Get 30% off today only!",
  iconUrl: "https://yourapp.com/icon.png",
  actionUrl: "https://yourapp.com/sale",
  target: {
    all: true, // or subscriptionIds: ["sub_..."], or externalUserIds: ["user_42"]
  }
});

console.log(`Delivered: ${response.deliveredCount}, Remaining Free: ${response.freePushesRemaining}`);
```

---

## Billing

```ts
// Get current credit balance
const balance = await cb.billing.getBalance();

// List available credit packages
const packages = await cb.billing.listPackages();

// List credit consumption/transaction history
const { items } = await cb.billing.listTransactions();
```

## Segments, Templates & Webhooks

The SDK also provides native access to `cb.segments`, `cb.templates`, and `cb.webhooks`.

```ts
// Example: Create a Webhook
await cb.webhooks.create({
  endpoint: "https://yourapp.com/webhooks/castbrick",
  eventType: "sms.delivered"
});
```

---

## Sender IDs

`cb.senders` requests and tracks the sender names your SMS are sent from. A new request
starts as `Pending` and is reviewed by CastBrick; follow it with `get(id)` or the
`SenderApproved` / `SenderRejected` webhook events. Partner accounts can request a
sender on behalf of one of their clients with `partnerClientId`.

```ts
// Request a sender (1-11 chars: letters, digits, space . - & with at least one letter; or 3-15 digits)
const id = await cb.senders.create({
  senderId: "LOJASOL",
  description: "Order notifications for Loja Sol",
  partnerClientId: clientId,        // optional, partner accounts only
});

// Attach supporting documents (PDF/PNG/JPEG, up to 5 MB, max 5 per sender)
import { readFile } from "node:fs/promises";
await cb.senders.uploadDocument(id, await readFile("alvara.pdf"), "alvara.pdf");
const docs = await cb.senders.listDocuments(id);
const { content, contentType, fileName } = await cb.senders.downloadDocument(docs[0].id);
await cb.senders.deleteDocument(docs[0].id);

// Track the request
const sender = await cb.senders.get(id);
// sender.status: "Pending" | "Approved" | "Rejected"; sender.rejectionReason when rejected

// List, update (renaming sends it back to "Pending"), delete
const all = await cb.senders.list();
await cb.senders.update(id, { senderId: "LOJASOL", description: "Orders", isDefault: true });
await cb.senders.delete(id);
```

`create` errors (`CastBrickApiError` 400): `Sender.Required`, `Sender.InvalidFormat`,
`SenderIdAlreadyExists`, or a partner client error when `partnerClientId` is not one of
your clients. `get` on an unknown id throws 404 `Sender.NotFound`.

```ts
import type { WebhookEnvelope, SenderReviewedPayload } from "castbrick-js";

function handle(body: WebhookEnvelope) {
  if (body.event === "SenderApproved" || body.event === "SenderRejected") {
    const d = body.data as SenderReviewedPayload;
    // d.id, d.senderId, d.status, d.rejectionReason, d.partnerClientId, d.reviewedAt
  }
}
```

---

## Partner Accounts (resellers)

If your workspace is a partner account, `cb.partner` manages the end clients you
resell SMS to. With an API key, use a **Full**, live (non-sandbox) key that is **not
linked to a client**; otherwise the API answers `403 Partner.ApiKeyNotAllowed`.

```ts
// Clients report for a period (defaults to the current month)
const { totals, items } = await cb.partner.listClients({ search: "kianda" });

// Create / read / update / delete
const { id } = await cb.partner.createClient({
  name: "Loja Kianda",
  contactEmail: "ana@kianda.ao",
  monthlySmsLimit: 5000,          // null/omitted = no limit
  resalePricePerSms: 12,          // optional, shown on statements
});
const client = await cb.partner.getClient(id, 6); // last 6 months
// Note: contact fields, notes and monthlySmsLimit are replaced on update (omitted = cleared)
await cb.partner.updateClient(id, { name: "Loja Kianda", monthlySmsLimit: 8000 });
await cb.partner.deleteClient(id);

// Pause / resume all sends of a client (keys are kept)
await cb.partner.suspendClient(id, "invoice overdue");
await cb.partner.resumeClient(id);

// Allocated balance: positive gives SMS, negative removes
const { balance } = await cb.partner.allocate(id, 1000, "December pack");

// SMS-only key linked to the client (full key is returned only once)
const key = await cb.partner.createClientKey(id, "POS");
await cb.partner.revokeClientKey(id, key.id);

// Read-only portal link for the end client
const { token } = await cb.partner.enablePortal(id);
await cb.partner.disablePortal(id);

// Monthly statement (JSON)
const statement = await cb.partner.getStatement(id, "2026-11");

// Bulk import from CSV (string or Blob/File); header must include "name"
const result = await cb.partner.importClients("name,email,limit\nLoja A,a@a.ao,500\n");
// → { created, skipped, errors: [{ line, message }] }

// Link (or unlink with null) existing keys and sender IDs to a client
await cb.partner.assignKey(keyId, id);
await cb.partner.assignSender(senderUuid, null);
```

To request new sender IDs for a client, use [`cb.senders.create({ senderId, partnerClientId })`](#sender-ids).

Sends from a client's key may fail with `PartnerClient.Suspended`,
`PartnerClient.MonthlyLimitReached` or `PartnerClient.InsufficientBalance`
(thrown as `CastBrickApiError`). Verification/OTP sends count toward the limit too.

### Partner webhooks

SMS webhook payloads include `partnerClientId` **only** when the message belongs to a
partner client (absent otherwise). A new event, `PartnerClientLimitReached`, fires when a
client hits its monthly limit or runs out of allocated balance:

```ts
import type { WebhookEnvelope, SmsWebhookPayload, PartnerClientLimitReachedPayload } from "castbrick-js";

function handle(body: WebhookEnvelope) {
  if (body.event === "PartnerClientLimitReached") {
    const d = body.data as PartnerClientLimitReachedPayload;
    // d.reason: "monthly_limit" | "allocation_exhausted"
  } else if (body.event === "SmsDelivered") {
    const d = body.data as SmsWebhookPayload;
    if (d.partnerClientId) { /* message sent for one of your clients */ }
  }
}
```

---

## Live Interactions

`cb.live` runs live polls, votes, word clouds, audience Q&A and quizzes. Participants
answer on the web (link or QR code) at `https://castbrick.co/e/{code}`; the presenter
screen is `https://castbrick.co/present/{presenterToken}` — treat the presenter token like
a secret. Requires a **Full** API key (SMS-only keys get `403`).

```ts
// Sessions
const { id } = await cb.live.createSession({ title: "Town hall", showResultsToAudience: true });
const session = await cb.live.getSession(id);   // code, presenterToken, activities…
const page = await cb.live.listSessions({ page: 1, pageSize: 20, search: "town" });
await cb.live.updateSession(id, { title: "Town hall 2026" });

// Activities: "Poll" | "Vote" | "WordCloud" | "QnA" | "Quiz"
const poll = await cb.live.createActivity(id, {
  type: "Poll",
  title: "Which topic next?",
  options: [{ label: "Pricing" }, { label: "Roadmap" }, { label: "Hiring" }],
  allowMultiple: true,
  maxChoices: 2,
});
const quiz = await cb.live.createActivity(id, {
  type: "Quiz",
  title: "Capital of Angola?",
  options: [{ label: "Luanda", isCorrect: true }, { label: "Benguela" }],
});
await cb.live.updateActivity(id, poll.id, { type: "Poll", title: "Which topic first?", options: [/* … */] });

// Run it
await cb.live.startSession(id);
await cb.live.openActivity(poll.id);   // one open activity at a time
await cb.live.closeActivity(poll.id);

// Results (counts/percentages, word cloud, Q&A texts and the quiz leaderboard)
const results = await cb.live.getResults(id);

// Moderation
await cb.live.approveResponse(responseId);           // Q&A question → shown on screen
await cb.live.rejectResponse(responseId);
await cb.live.setWordHidden(wordCloudId, "spam");    // hide a word cloud word (false = show again)

await cb.live.endSession(id);                        // closes the open activity; cannot be undone
await cb.live.deleteActivity(quiz.id);
await cb.live.deleteSession(id);
```

Webhook events `LiveSessionStarted`, `LiveActivityClosed` and `LiveSessionEnded` carry the
session and its results (`LiveSessionStartedPayload`, `LiveActivityClosedPayload`,
`LiveSessionEndedPayload`). They are never sent per vote.

---

## Error Handling

```ts
import { CastBrick, CastBrickApiError } from "castbrick-js";

try {
  await cb.sms.send({ recipients: ["+244923000000"], content: "Hello!" });
} catch (err) {
  if (err instanceof CastBrickApiError) {
    console.error(`API error ${err.status}:`, err.message);
    // 401 → invalid or revoked API key
    // 402 → insufficient credits
    // 422 → validation error
  }
}
```

---

## TypeScript

The SDK is written in TypeScript and exports all types:

```ts
import type {
  SendSmsRequest,
  SmsListParams,
  SmsMessage,
  Broadcast,
  Contact,
  ContactList,
  PagedResult,
  IssuePushTokenRequest,
  IssuePushTokenResponse,
  PublishEventRequest,
  PublishEventResponse,
  PushEvent,
  PushClientStatus,
  // Sender IDs
  SmsSender,
  CreateSmsSenderRequest,
  UpdateSmsSenderRequest,
  SenderDocument,
  SenderDocumentFile,
  // Partner accounts
  PartnerClient,
  PartnerClientDetail,
  SavePartnerClientRequest,
  PartnerClientStatement,
  // Webhook payloads
  WebhookEnvelope,
  SmsWebhookPayload,
  PartnerClientLimitReachedPayload,
  SenderReviewedPayload,
} from "castbrick-js";
```

---

## Publishing

Releases are published by GitHub Actions when a `v*` tag is pushed.
The workflow uses npm Trusted Publishing through OIDC, so no `NPM_TOKEN` secret is required.

In npmjs.com package settings for `castbrick-js`, add a trusted publisher with:

- Publisher: GitHub Actions
- Owner: `IldySilva`
- Repository: `castbrick-js`
- Workflow: `.github/workflows/publish.yml`

---

## License

MIT
