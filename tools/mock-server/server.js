#!/usr/bin/env node
/**
 * CastBrick Canonical Mock API Server
 * Lightweight, zero-dependency HTTP server for automated testing of CastBrick SDKs.
 */

import http from 'node:http';
import { URL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load canonical OpenAPI specification
let openApiSpec = null;
const possibleSpecPaths = [
  path.resolve(__dirname, '../specs/openapi.json'),
  path.resolve(__dirname, '../../tools/specs/openapi.json'),
  path.resolve(__dirname, './specs/openapi.json'),
  path.resolve(process.cwd(), 'tools/specs/openapi.json'),
];

for (const p of possibleSpecPaths) {
  if (fs.existsSync(p)) {
    try {
      openApiSpec = JSON.parse(fs.readFileSync(p, 'utf-8'));
      break;
    } catch {}
  }
}

if (openApiSpec) {
  console.log(`[CASTBRICK-MOCK] OpenAPI contract loaded: "${openApiSpec.info?.title} v${openApiSpec.info?.version}"`);
} else {
  console.warn('[CASTBRICK-MOCK] Warning: OpenAPI spec not found. Running without strict schema validation.');
}

function validateOpenApiPayload(schemaName, body) {
  if (!openApiSpec || !openApiSpec.components || !openApiSpec.components.schemas) {
    return null;
  }
  const schema = openApiSpec.components.schemas[schemaName];
  if (!schema) return null;

  if (schema.required) {
    for (const field of schema.required) {
      if (body[field] === undefined || body[field] === null || body[field] === '') {
        return `OpenAPI Contract Error: Missing required field '${field}' (schema: ${schemaName})`;
      }
    }
  }

  if (schema.properties) {
    for (const [prop, propSchema] of Object.entries(schema.properties)) {
      if (body[prop] !== undefined && body[prop] !== null) {
        if (propSchema.type === 'array' && !Array.isArray(body[prop])) {
          return `OpenAPI Contract Error: Field '${prop}' must be an array (schema: ${schemaName})`;
        }
        if (propSchema.type === 'string' && typeof body[prop] !== 'string') {
          return `OpenAPI Contract Error: Field '${prop}' must be a string (schema: ${schemaName})`;
        }
        if (propSchema.type === 'boolean' && typeof body[prop] !== 'boolean') {
          return `OpenAPI Contract Error: Field '${prop}' must be a boolean (schema: ${schemaName})`;
        }
        if (propSchema.type === 'number' && typeof body[prop] !== 'number') {
          return `OpenAPI Contract Error: Field '${prop}' must be a number (schema: ${schemaName})`;
        }
      }
    }
  }
  return null;
}

const PORT = parseInt(process.env.PORT || process.argv[2] || '8787', 10);
const HOST = process.env.HOST || '127.0.0.1';

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(body);
}

function sendNoContent(res) {
  res.writeHead(204, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end();
}

const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = parsedUrl.pathname;

  // Normalize path (strip /v1 prefix if present)
  if (pathname.startsWith('/v1/')) {
    pathname = pathname.substring(3);
  } else if (pathname === '/v1') {
    pathname = '/';
  }

  // Health check endpoint (public)
  if (pathname === '/health' || pathname === '/') {
    return sendJson(res, 200, {
      status: 'ok',
      service: 'castbrick-mock-api',
      timestamp: new Date().toISOString(),
    });
  }

  // Check Authorization header for all other endpoints
  const authHeader = req.headers['authorization'] || '';
  if (
    !authHeader.startsWith('Bearer ') ||
    authHeader === 'Bearer bad' ||
    authHeader === 'Bearer invalid' ||
    authHeader === 'Bearer invalid_key' ||
    authHeader.length <= 10
  ) {
    return sendJson(res, 401, {
      error: 'Unauthorized',
      message: 'A valid Bearer API key is required.',
    });
  }

  // Read JSON body if POST / PUT
  let body = {};
  if (req.method === 'POST' || req.method === 'PUT') {
    try {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      const rawBody = Buffer.concat(chunks).toString('utf-8');
      if ((req.headers['content-type'] || '').startsWith('multipart/form-data')) {
        body = { __multipart: rawBody };
      } else if (rawBody.trim().length > 0) {
        body = JSON.parse(rawBody);
      }
    } catch {
      return sendJson(res, 400, {
        error: 'BadRequest',
        message: 'Invalid JSON payload.',
      });
    }
  }

  // Simulated error trigger
  if (pathname.startsWith('/test/error/')) {
    const code = parseInt(pathname.split('/').pop() || '500', 10);
    return sendJson(res, code, {
      error: 'SimulatedError',
      status: code,
      message: `Triggered simulated error ${code}`,
    });
  }

  // -------------------------------------------------------------
  // SMS Endpoints
  // -------------------------------------------------------------
  if (pathname === '/sms/send' && req.method === 'POST') {
    const contractError = validateOpenApiPayload('SendSmsRequest', body);
    if (contractError) {
      return sendJson(res, 422, {
        error: 'OpenApiContractViolation',
        message: contractError,
        schema: 'SendSmsRequest',
      });
    }

    const recipients = body.recipients || (body.to ? (Array.isArray(body.to) ? body.to : [body.to]) : []);
    const count = recipients.length || 1;
    const now = new Date().toISOString();
    return sendJson(res, 200, {
      id: 'a0000000-0000-0000-0000-000000000001',
      messageId: 'a0000000-0000-0000-0000-000000000001',
      status: 'Queued',
      recipientsCount: count,
      recipientCount: count,
      costAoa: 10,
      timestamp: now,
      createdAt: now,
    });
  }

  if (pathname === '/sms/estimate' && req.method === 'POST') {
    return sendJson(res, 200, {
      partsCount: 1,
      recipientsCount: Array.isArray(body.recipients) ? body.recipients.length : 1,
      estimatedCostAoa: 10,
    });
  }

  if (pathname === '/sms' && req.method === 'GET') {
    const now = new Date().toISOString();
    return sendJson(res, 200, {
      items: [
        {
          id: 'a0000000-0000-0000-0000-000000000001',
          messageId: 'a0000000-0000-0000-0000-000000000001',
          content: 'Hello from CastBrick Mock!',
          message: 'Hello from CastBrick Mock!',
          phone: '+244923000000',
          recipientPhone: '+244923000000',
          status: 'Delivered',
          retryCount: 0,
          createdAt: now,
        },
      ],
      totalCount: 1,
      pageNumber: 1,
      pageSize: 20,
    });
  }

  // -------------------------------------------------------------
  // Sender ID Endpoints (must come before the generic /sms/{id} routes)
  // -------------------------------------------------------------
  const SENDER_ID = 'b1000000-0000-0000-0000-000000000001';
  const SENDER_DOC_ID = 'b2000000-0000-0000-0000-000000000001';
  const mockSender = (id, overrides = {}) => ({
    id,
    senderId: 'LOJASOL',
    description: 'Loja Sol notifications',
    status: 'Pending',
    isDefault: false,
    createdAt: '2026-12-01T10:00:00Z',
    partnerClientId: 'e0000000-0000-0000-0000-000000000001',
    partnerClientName: 'Loja Kianda',
    rejectionReason: null,
    reviewedAt: null,
    ...overrides,
  });
  let sm;

  if (pathname === '/sms/senders' && req.method === 'GET') {
    return sendJson(res, 200, [
      mockSender(SENDER_ID),
      mockSender('b1000000-0000-0000-0000-000000000002', {
        senderId: 'KIANDA', status: 'Rejected', partnerClientId: null, partnerClientName: null,
        rejectionReason: 'Brand not proven', reviewedAt: '2026-12-02T09:00:00Z',
      }),
    ]);
  }

  if (pathname === '/sms/senders' && req.method === 'POST') {
    if (!body.senderId) return sendJson(res, 400, { title: 'Sender.Required', status: 400 });
    if (!/^(?=.*[A-Za-z])[A-Za-z0-9 .\-&]{1,11}$|^[0-9]{3,15}$/.test(body.senderId.trim())) {
      return sendJson(res, 400, { title: 'Sender.InvalidFormat', status: 400 });
    }
    return sendJson(res, 200, SENDER_ID);
  }

  if ((sm = pathname.match(/^\/sms\/senders\/documents\/([^/]+)$/))) {
    if (req.method === 'GET') {
      const content = Buffer.from('%PDF-1.4 mock');
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Length': content.length,
        'Content-Disposition': 'attachment; filename=alvara.pdf; filename*=UTF-8\'\'alvar%C3%A1.pdf',
      });
      return res.end(content);
    }
    if (req.method === 'DELETE') return sendNoContent(res);
  }

  if ((sm = pathname.match(/^\/sms\/senders\/([^/]+)\/documents$/))) {
    if (req.method === 'POST') {
      const raw = body.__multipart || '';
      const nameMatch = raw.match(/name="file"; filename="([^"]+)"\r?\nContent-Type: ([^\r\n]+)/);
      if (!nameMatch) return sendJson(res, 400, { detail: 'No file provided.' });
      if (!['application/pdf', 'image/png', 'image/jpeg'].includes(nameMatch[2].toLowerCase())) {
        return sendJson(res, 400, { title: 'Partner.DocType', status: 400 });
      }
      return sendJson(res, 200, {
        id: SENDER_DOC_ID, fileName: nameMatch[1], contentType: nameMatch[2],
        size: 13, uploadedAt: '2026-12-03T10:00:00Z',
      });
    }
    if (req.method === 'GET') {
      return sendJson(res, 200, [{
        id: SENDER_DOC_ID, fileName: 'alvara.pdf', contentType: 'application/pdf',
        size: 13, uploadedAt: '2026-12-03T10:00:00Z',
      }]);
    }
  }

  if ((sm = pathname.match(/^\/sms\/senders\/([^/]+)$/))) {
    if (req.method === 'GET') {
      if (sm[1] === 'b1000000-0000-0000-0000-00000000dead') {
        return sendJson(res, 404, { title: 'Sender.NotFound', status: 404 });
      }
      return sendJson(res, 200, mockSender(sm[1]));
    }
    if (req.method === 'PUT') {
      if (!body.senderId || typeof body.isDefault !== 'boolean') return sendJson(res, 400, { error: 'BadRequest' });
      return sendJson(res, 200, true);
    }
    if (req.method === 'DELETE') return sendJson(res, 200, true);
  }

  if (pathname.startsWith('/sms/') && req.method === 'DELETE') {
    return sendNoContent(res);
  }

  if (pathname.startsWith('/sms/') && req.method === 'GET') {
    const id = pathname.replace('/sms/', '');
    return sendJson(res, 200, {
      id: id || 'a0000000-0000-0000-0000-000000000001',
      content: 'Hello from CastBrick Mock!',
      phone: '+244923000000',
      status: 'Delivered',
      createdAt: new Date().toISOString(),
    });
  }

  // -------------------------------------------------------------
  // Contacts & Audience Endpoints
  // -------------------------------------------------------------
  if ((pathname === '/contacts' || pathname === '/audience/contacts') && req.method === 'POST') {
    return sendJson(res, 201, {
      id: 'b0000000-0000-0000-0000-000000000001',
      name: body.name || 'Test Contact',
      phone: body.phone || body.endpoint || '+244923000000',
      phoneNumber: body.phone || body.endpoint || '+244923000000',
      endpoint: body.phone || body.endpoint || '+244923000000',
      tenantId: '00000000-0000-0000-0000-000000000001',
      createdAt: new Date().toISOString(),
    });
  }

  if ((pathname === '/contacts' || pathname === '/audience/contacts') && req.method === 'GET') {
    return sendJson(res, 200, {
      items: [
        {
          id: 'b0000000-0000-0000-0000-000000000001',
          name: 'Jane Doe',
          phone: '+244923000000',
          phoneNumber: '+244923000000',
          endpoint: '+244923000000',
          tenantId: '00000000-0000-0000-0000-000000000001',
          createdAt: new Date().toISOString(),
        },
      ],
      totalCount: 1,
      pageNumber: 1,
      pageSize: 20,
    });
  }

  if ((pathname.startsWith('/contacts/') || pathname.startsWith('/audience/contacts/')) && req.method === 'GET') {
    const id = pathname.split('/').pop();
    return sendJson(res, 200, {
      id: id || 'b0000000-0000-0000-0000-000000000001',
      name: 'Jane Doe',
      phone: '+244923000000',
      phoneNumber: '+244923000000',
      endpoint: '+244923000000',
      tenantId: '00000000-0000-0000-0000-000000000001',
      createdAt: new Date().toISOString(),
    });
  }

  if ((pathname.startsWith('/contacts/') || pathname.startsWith('/audience/contacts/')) && req.method === 'DELETE') {
    return sendNoContent(res);
  }

  if (pathname === '/audience/lists' && req.method === 'GET') {
    return sendJson(res, 200, {
      items: [
        {
          id: 'd0000000-0000-0000-0000-000000000001',
          name: 'Default List',
          contactCount: 10,
          tenantId: '00000000-0000-0000-0000-000000000001',
          createdAt: new Date().toISOString(),
        },
      ],
      totalCount: 1,
      pageNumber: 1,
      pageSize: 20,
    });
  }

  // -------------------------------------------------------------
  // Broadcasts Endpoints
  // -------------------------------------------------------------
  if (pathname === '/broadcasts' && req.method === 'POST') {
    const contractError = validateOpenApiPayload('CreateBroadcastRequest', body);
    if (contractError) {
      return sendJson(res, 422, {
        error: 'OpenApiContractViolation',
        message: contractError,
        schema: 'CreateBroadcastRequest',
      });
    }

    const msg = body.message || body.content || 'Mock broadcast message';
    return sendJson(res, 201, {
      id: 'c0000000-0000-0000-0000-000000000001',
      name: body.name || 'Mock Broadcast Campaign',
      status: 'Scheduled',
      message: msg,
      content: msg,
      totalRecipients: 100,
      tenantId: '00000000-0000-0000-0000-000000000001',
      createdAt: new Date().toISOString(),
    });
  }

  if (pathname === '/broadcasts' && req.method === 'GET') {
    return sendJson(res, 200, {
      items: [
        {
          id: 'c0000000-0000-0000-0000-000000000001',
          name: 'Marketing Launch',
          status: 'Completed',
          message: 'Marketing Launch SMS',
          content: 'Marketing Launch SMS',
          totalRecipients: 50,
          tenantId: '00000000-0000-0000-0000-000000000001',
          createdAt: new Date().toISOString(),
        },
      ],
      totalCount: 1,
      pageNumber: 1,
      pageSize: 20,
    });
  }

  if (pathname.startsWith('/broadcasts/') && req.method === 'GET') {
    const id = pathname.replace('/broadcasts/', '');
    return sendJson(res, 200, {
      id: id || 'c0000000-0000-0000-0000-000000000001',
      name: 'Marketing Launch',
      status: 'Completed',
      message: 'Marketing Launch SMS',
      content: 'Marketing Launch SMS',
      totalRecipients: 50,
      tenantId: '00000000-0000-0000-0000-000000000001',
      createdAt: new Date().toISOString(),
    });
  }

  // -------------------------------------------------------------
  // Push Notifications Endpoints
  // -------------------------------------------------------------
  if (pathname === '/push/tokens' && req.method === 'POST') {
    return sendJson(res, 200, {
      token: 'push_mock_token_abc123',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
  }

  if (pathname === '/push/publish' && req.method === 'POST') {
    return sendJson(res, 200, {
      messageId: 'push_msg_mock_789',
      channel: body.channel || 'default',
      event: body.event || 'test',
      delivered: true,
      timestamp: new Date().toISOString(),
    });
  }

  // -------------------------------------------------------------
  // Billing / Balance Endpoints
  // -------------------------------------------------------------
  if (pathname === '/billing/balance' && req.method === 'GET') {
    return sendJson(res, 200, {
      balance: 50000.0,
      credits: 5000,
      currency: 'AOA',
      prepaid: true,
      lowBalanceThreshold: 500.0,
      alertEmail: 'admin@castbrick.co',
      lastAlertSentAt: null,
    });
  }

  // -------------------------------------------------------------
  // Partner accounts Endpoints
  // -------------------------------------------------------------
  const CLIENT_ID = 'e0000000-0000-0000-0000-000000000001';
  const partnerClient = () => ({
    id: CLIENT_ID,
    name: 'Loja Kianda',
    contactName: 'Ana',
    contactEmail: 'ana@kianda.ao',
    contactPhone: '+244923000001',
    createdAt: new Date().toISOString(),
    monthlySmsLimit: 1000,
    usedThisMonth: 120,
    sent: 120,
    delivered: 118,
    failed: 2,
    cost: 120,
    keys: 1,
    senders: 1,
    lastSentAt: null,
    verificationsSent: 0,
    suspendedAt: null,
    usesAllocation: false,
    allocationBalance: null,
    resalePricePerSms: null,
  });

  if (pathname === '/partner/clients' && req.method === 'GET') {
    const now = new Date().toISOString();
    return sendJson(res, 200, {
      from: now,
      to: now,
      totals: { clients: 1, sent: 120, delivered: 118, failed: 2, cost: 120, atLimit: 0 },
      items: [partnerClient()],
    });
  }

  if (pathname === '/partner/clients' && req.method === 'POST') {
    if (!body.name) return sendJson(res, 400, { error: 'BadRequest', message: 'name is required' });
    return sendJson(res, 200, { id: CLIENT_ID });
  }

  if (pathname === '/partner/clients/import' && req.method === 'POST') {
    const raw = body.__multipart || '';
    if (!raw.includes('name="file"')) return sendJson(res, 400, { detail: 'No file provided.' });
    const lines = raw.split(/\r?\n/).filter((l) => !l.startsWith('Content-') && (l.includes(',') || l.includes(';')));
    return sendJson(res, 200, { created: Math.max(lines.length - 1, 0), skipped: 0, errors: [] });
  }

  let m;
  if ((m = pathname.match(/^\/partner\/clients\/([^/]+)$/))) {
    if (req.method === 'GET') {
      const c = partnerClient();
      return sendJson(res, 200, {
        ...c,
        id: m[1],
        notes: null,
        unitPriceKz: null,
        keys: [],
        senders: [],
        months: [],
        suspendedReason: null,
        allocatedTotal: null,
        allocations: null,
        notifyContact: false,
        portalToken: null,
        monthsRequested: Number(parsedUrl.searchParams.get('months') || 6),
      });
    }
    if (req.method === 'PUT') return sendNoContent(res);
    if (req.method === 'DELETE') return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/partner\/clients\/([^/]+)\/(suspend|resume)$/)) && req.method === 'POST') {
    return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/partner\/clients\/([^/]+)\/allocations$/)) && req.method === 'POST') {
    if (typeof body.amount !== 'number') return sendJson(res, 400, { error: 'BadRequest' });
    return sendJson(res, 200, { balance: 500 + body.amount });
  }

  if ((m = pathname.match(/^\/partner\/clients\/([^/]+)\/keys$/)) && req.method === 'POST') {
    return sendJson(res, 200, { id: 'f0000000-0000-0000-0000-000000000001', name: body.name || 'Client key', key: 'cb_live_mock_full_key' });
  }

  if ((m = pathname.match(/^\/partner\/clients\/([^/]+)\/keys\/([^/]+)$/)) && req.method === 'DELETE') {
    return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/partner\/clients\/([^/]+)\/portal$/))) {
    if (req.method === 'POST') return sendJson(res, 200, { token: 'portal_mock_token' });
    if (req.method === 'DELETE') return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/partner\/clients\/([^/]+)\/statement$/)) && req.method === 'GET') {
    return sendJson(res, 200, {
      partnerName: 'Mock Partner',
      partnerLogoUrl: null,
      clientId: m[1],
      clientName: 'Loja Kianda',
      contactName: null,
      contactEmail: null,
      period: parsedUrl.searchParams.get('period') || '2026-12',
      sent: 10,
      delivered: 9,
      failed: 1,
      verificationsSent: 2,
      billable: 11,
      resalePricePerSms: null,
      resaleAmountKz: null,
      days: [{ date: '2026-12-01', sms: 9, verificationsSent: 2 }],
      senders: [{ senderId: 'KIANDA', sms: 9 }],
    });
  }

  if ((m = pathname.match(/^\/partner\/(keys|senders)\/([^/]+)\/client$/)) && req.method === 'PUT') {
    if (!('clientId' in body)) return sendJson(res, 400, { error: 'BadRequest' });
    return sendNoContent(res);
  }

  // -------------------------------------------------------------
  // Live interactions Endpoints
  // -------------------------------------------------------------
  const SESSION_ID = 'a1000000-0000-0000-0000-000000000001';
  const ACTIVITY_ID = 'a2000000-0000-0000-0000-000000000001';

  if (pathname === '/live/sessions' && req.method === 'GET') {
    const page = Number(parsedUrl.searchParams.get('page') || 1);
    return sendJson(res, 200, {
      items: [{
        id: SESSION_ID, title: 'Town hall', keyword: null, code: 'K7M2QX', status: 'Draft', channels: ['Web'],
        activities: 1, participants: 0, createdAt: new Date().toISOString(), startedAt: null, endedAt: null,
      }],
      totalCount: 1, pageNumber: page, totalPages: 1, hasNextPage: false, hasPreviousPage: false,
    });
  }

  if (pathname === '/live/sessions' && req.method === 'POST') {
    if (!body.title) return sendJson(res, 400, { title: 'Live.InvalidTitle', status: 400 });
    return sendJson(res, 200, { id: SESSION_ID });
  }

  if ((m = pathname.match(/^\/live\/sessions\/([^/]+)$/))) {
    if (req.method === 'GET') {
      return sendJson(res, 200, {
        id: m[1], title: 'Town hall', keyword: null, shortCode: '484', code: 'K7M2QX',
        presenterToken: 'presenter_mock_token', status: 'Draft', channels: ['Web'], currentActivityId: null,
        showResultsToAudience: true, createdAt: new Date().toISOString(), startedAt: null, endedAt: null,
        participants: 0, responses: 0,
        activities: [{
          id: ACTIVITY_ID, type: 'Poll', title: 'Favourite day?', order: 0, status: 'Pending', allowMultiple: false,
          maxChoices: 1, allowChange: true, channels: [], openedAt: null, closedAt: null,
          options: [
            { id: 'o1', key: 'A', label: 'Friday', order: 0, isCorrect: false },
            { id: 'o2', key: 'B', label: 'Saturday', order: 1, isCorrect: false },
          ],
        }],
      });
    }
    if (req.method === 'PUT' || req.method === 'DELETE') return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/live\/sessions\/([^/]+)\/(start|end)$/)) && req.method === 'POST') {
    return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/live\/sessions\/([^/]+)\/activities$/)) && req.method === 'POST') {
    if (!body.type || !body.title) return sendJson(res, 400, { title: 'Live.InvalidType', status: 400 });
    return sendJson(res, 200, { id: ACTIVITY_ID });
  }

  if ((m = pathname.match(/^\/live\/sessions\/([^/]+)\/activities\/([^/]+)$/)) && req.method === 'PUT') {
    return sendJson(res, 200, { id: m[2] });
  }

  if ((m = pathname.match(/^\/live\/sessions\/([^/]+)\/results$/)) && req.method === 'GET') {
    return sendJson(res, 200, {
      sessionId: m[1], status: 'Live', currentActivityId: ACTIVITY_ID, participants: 3,
      activities: [{
        id: ACTIVITY_ID, type: 'Quiz', title: 'Capital of Angola?', status: 'Closed', participants: 3, responses: 3,
        options: [
          { id: 'o1', key: 'A', label: 'Luanda', count: 2, percent: 66.7, isCorrect: true },
          { id: 'o2', key: 'B', label: 'Benguela', count: 1, percent: 33.3, isCorrect: false },
        ],
        words: [], texts: [],
      }],
      leaderboard: [{ rank: 1, name: 'Ana', correct: 1, answered: 1 }],
    });
  }

  if ((m = pathname.match(/^\/live\/activities\/([^/]+)$/)) && req.method === 'DELETE') {
    return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/live\/activities\/([^/]+)\/(open|close)$/)) && req.method === 'POST') {
    return sendNoContent(res);
  }

  if ((m = pathname.match(/^\/live\/activities\/([^/]+)\/words$/)) && req.method === 'POST') {
    if (!body.text) return sendJson(res, 400, { title: 'Live.EmptyText', status: 400 });
    return sendJson(res, 200, { updated: body.hide === false ? 1 : 2 });
  }

  if ((m = pathname.match(/^\/live\/responses\/([^/]+)\/(approve|reject)$/)) && req.method === 'POST') {
    return sendNoContent(res);
  }

  // -------------------------------------------------------------
  // Fallback 404
  // -------------------------------------------------------------
  return sendJson(res, 404, {
    error: 'NotFound',
    message: `Endpoint ${req.method} ${pathname} not found on mock server.`,
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[CASTBRICK-MOCK] Server listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  console.log('[CASTBRICK-MOCK] Shutting down...');
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
