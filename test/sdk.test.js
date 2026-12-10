import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { CastBrick, CastBrickApiError } from '../dist/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const BASE_URL = process.env.CASTBRICK_BASE_URL || 'http://127.0.0.1:8787/v1';
const API_KEY = process.env.CASTBRICK_API_KEY || 'test_api_key';

let mockProc = null;

test.before(async () => {
  try {
    const healthUrl = BASE_URL.replace(/\/v1\/?$/, '') + '/health';
    const res = await fetch(healthUrl);
    if (res.ok) return;
  } catch {
    // not running
  }
  const serverPath = resolve(__dirname, '../tools/mock-server/server.js');
  mockProc = spawn(process.execPath, [serverPath, '8787'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 500));
});

test.after(() => {
  if (mockProc) {
    mockProc.kill();
  }
});

test('CastBrick client requires an apiKey', () => {
  assert.throws(
    () => new CastBrick({ apiKey: '' }),
    /apiKey is required/
  );
});

test('CastBrick exposes all resources when initialized', () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  assert.ok(cb.sms, 'sms resource should exist');
  assert.ok(cb.contacts, 'contacts resource should exist');
  assert.ok(cb.broadcasts, 'broadcasts resource should exist');
  assert.ok(cb.push, 'push resource should exist');
  assert.ok(cb.billing, 'billing resource should exist');
  assert.ok(cb.partner, 'partner resource should exist');
  assert.ok(cb.live, 'live resource should exist');
});

test('sms.send dispatches message and returns queued status', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const res = await cb.sms.send({
    recipients: ['+244923000000'],
    content: 'Automated test SMS',
  });
  assert.ok(res.id, 'Response should contain message id');
  assert.equal(res.status, 'Queued');
  assert.equal(res.recipientsCount, 1);
});

test('sms.list returns paginated results', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const res = await cb.sms.list({ page: 1, pageSize: 10 });
  assert.ok(Array.isArray(res.items), 'items should be an array');
  assert.ok(res.totalCount >= 1, 'totalCount should be >= 1');
});

test('contacts.create and contacts.list', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const contact = await cb.contacts.create({
    name: 'Carlos Manuel',
    phone: '+244923111222',
  });
  assert.ok(contact.id, 'contact should have id');
  assert.equal(contact.name, 'Carlos Manuel');

  const list = await cb.contacts.list({ page: 1, pageSize: 5 });
  assert.ok(Array.isArray(list.items));
});

test('broadcasts.create and broadcasts.list', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const bc = await cb.broadcasts.create({
    name: 'Promo Black Friday',
    content: 'Descontos exclusivos',
  });
  assert.ok(bc.id, 'broadcast should have id');
  assert.equal(bc.status, 'Scheduled');

  const list = await cb.broadcasts.list();
  assert.ok(Array.isArray(list.items));
});

test('push.publish event and push.issueToken', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const tokenRes = await cb.push.issueToken({ channels: ['notifications'] });
  assert.ok(tokenRes.token, 'token response should include token');

  const pubRes = await cb.push.publish({
    channel: 'notifications',
    event: 'user.signup',
    data: { id: 'u_123' },
  });
  assert.ok(pubRes.messageId, 'publish response should have messageId');
  assert.equal(pubRes.delivered, true);
});

test('billing.getBalance returns credit balance', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const billing = await cb.billing.getBalance();
  assert.equal(billing.currency, 'AOA');
  assert.equal(typeof billing.balance, 'number');
});

test('CastBrickApiError thrown when API key is invalid (401)', async () => {
  const cb = new CastBrick({ apiKey: 'invalid_key', baseUrl: BASE_URL });
  await assert.rejects(
    async () => {
      await cb.sms.send({ recipients: ['+244923000000'], content: 'fail' });
    },
    (err) => {
      assert.ok(err instanceof CastBrickApiError);
      assert.equal(err.status, 401);
      return true;
    }
  );
});

test('partner.listClients returns the clients report', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const report = await cb.partner.listClients({ search: 'Kianda' });
  assert.ok(Array.isArray(report.items));
  assert.equal(report.totals.clients, 1);
  assert.equal(report.items[0].name, 'Loja Kianda');
});

test('partner client CRUD, suspend/resume', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const { id } = await cb.partner.createClient({ name: 'Loja Kianda', monthlySmsLimit: 1000 });
  assert.ok(id, 'createClient should return id');

  const detail = await cb.partner.getClient(id, 3);
  assert.equal(detail.id, id);
  assert.equal(detail.monthsRequested, 3);

  assert.equal(await cb.partner.updateClient(id, { name: 'Loja Kianda 2' }), undefined);
  assert.equal(await cb.partner.suspendClient(id, 'unpaid invoice'), undefined);
  assert.equal(await cb.partner.resumeClient(id), undefined);
  assert.equal(await cb.partner.deleteClient(id), undefined);
});

test('partner.allocate returns the new balance', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const res = await cb.partner.allocate('e0000000-0000-0000-0000-000000000001', 250, 'December top-up');
  assert.equal(res.balance, 750);
});

test('partner client keys and portal', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const id = 'e0000000-0000-0000-0000-000000000001';
  const key = await cb.partner.createClientKey(id, 'POS');
  assert.equal(key.name, 'POS');
  assert.ok(key.key, 'full key should be returned once');
  assert.equal(await cb.partner.revokeClientKey(id, key.id), undefined);

  const portal = await cb.partner.enablePortal(id);
  assert.ok(portal.token);
  assert.equal(await cb.partner.disablePortal(id), undefined);
});

test('partner.getStatement returns JSON statement for the period', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const s = await cb.partner.getStatement('e0000000-0000-0000-0000-000000000001', '2026-11');
  assert.equal(s.period, '2026-11');
  assert.equal(s.billable, 11);
  assert.ok(Array.isArray(s.days));
});

test('partner.importClients uploads CSV as multipart', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const res = await cb.partner.importClients('name,email,limit\nLoja A,a@a.ao,500\nLoja B,b@b.ao,1000\n');
  assert.equal(res.created, 2);
  assert.deepEqual(res.errors, []);
});

test('partner.assignKey / assignSender link and unlink', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const clientId = 'e0000000-0000-0000-0000-000000000001';
  assert.equal(await cb.partner.assignKey('k1', clientId), undefined);
  assert.equal(await cb.partner.assignKey('k1', null), undefined);
  assert.equal(await cb.partner.assignSender('s1', clientId), undefined);
  assert.equal(await cb.partner.assignSender('s1', null), undefined);
});

test('sms.list accepts optional partnerClientId filter', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const res = await cb.sms.list({ partnerClientId: 'e0000000-0000-0000-0000-000000000001' });
  assert.ok(Array.isArray(res.items));
});

test('live.listSessions returns a paged result', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const page = await cb.live.listSessions({ page: 1, pageSize: 10, search: 'town' });
  assert.equal(page.totalCount, 1);
  assert.equal(page.items[0].code, 'K7M2QX');
});

test('live session CRUD, start/end', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const { id } = await cb.live.createSession({ title: 'Town hall', showResultsToAudience: true });
  assert.ok(id, 'createSession should return id');

  const s = await cb.live.getSession(id);
  assert.equal(s.id, id);
  assert.equal(s.presenterToken, 'presenter_mock_token');
  assert.equal(s.activities[0].options.length, 2);

  assert.equal(await cb.live.updateSession(id, { title: 'Town hall 2' }), undefined);
  assert.equal(await cb.live.startSession(id), undefined);
  assert.equal(await cb.live.endSession(id), undefined);
  assert.equal(await cb.live.deleteSession(id), undefined);
});

test('live activities: create, update, open/close, delete', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const sessionId = 'a1000000-0000-0000-0000-000000000001';
  const { id } = await cb.live.createActivity(sessionId, {
    type: 'Quiz',
    title: 'Capital of Angola?',
    options: [{ label: 'Luanda', isCorrect: true }, { label: 'Benguela' }],
  });
  assert.ok(id);
  const updated = await cb.live.updateActivity(sessionId, id, { type: 'WordCloud', title: 'One word' });
  assert.equal(updated.id, id);
  assert.equal(await cb.live.openActivity(id), undefined);
  assert.equal(await cb.live.closeActivity(id), undefined);
  assert.equal(await cb.live.deleteActivity(id), undefined);
});

test('live.getResults returns options and leaderboard', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  const r = await cb.live.getResults('a1000000-0000-0000-0000-000000000001');
  assert.equal(r.activities[0].options[0].percent, 66.7);
  assert.equal(r.leaderboard?.[0].name, 'Ana');
});

test('live moderation', async () => {
  const cb = new CastBrick({ apiKey: API_KEY, baseUrl: BASE_URL });
  assert.equal(await cb.live.approveResponse('r1'), undefined);
  assert.equal(await cb.live.rejectResponse('r1'), undefined);
  assert.equal((await cb.live.setWordHidden('a2000000-0000-0000-0000-000000000001', 'spam')).updated, 2);
  assert.equal((await cb.live.setWordHidden('a2000000-0000-0000-0000-000000000001', 'spam', false)).updated, 1);
});
