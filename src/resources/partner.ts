import type { CastBrickClient } from "../client.js";
import type {
  CreatePartnerClientResponse,
  CreatedPartnerClientKey,
  PartnerClientAllocationResponse,
  PartnerClientDetail,
  PartnerClientImportResult,
  PartnerClientListParams,
  PartnerClientPortalResponse,
  PartnerClientsReport,
  PartnerClientStatement,
  SavePartnerClientRequest,
} from "../types.js";

/**
 * Partner accounts (resellers).
 *
 * Requires a partner workspace. With an API key, the key must have `Full`
 * permission, be a live (non-sandbox) key and must NOT be linked to a client —
 * otherwise the API returns 403 `Partner.ApiKeyNotAllowed`.
 */
export class PartnerResource {
  constructor(private readonly client: CastBrickClient) {}

  /** List partner clients with sends for the period, limits and allocation balance */
  listClients(params: PartnerClientListParams = {}): Promise<PartnerClientsReport> {
    const query: Record<string, string> = {};
    if (params.from) query.from = params.from;
    if (params.to) query.to = params.to;
    if (params.search) query.search = params.search;
    return this.client.get<PartnerClientsReport>("/partner/clients", query);
  }

  /** Get a client's detail: limit, balance, keys, senders and per-month billing */
  getClient(id: string, months = 6): Promise<PartnerClientDetail> {
    return this.client.get<PartnerClientDetail>(`/partner/clients/${id}`, { months });
  }

  /** Create a client. Returns `{ id }`. */
  createClient(data: SavePartnerClientRequest): Promise<CreatePartnerClientResponse> {
    return this.client.post<CreatePartnerClientResponse>("/partner/clients", data);
  }

  /**
   * Update a client. Contact fields, notes and `monthlySmsLimit` are replaced
   * (omitted = cleared); `resalePricePerSms`, `usesAllocation` and
   * `notifyContact` keep their current value when omitted.
   */
  updateClient(id: string, data: SavePartnerClientRequest): Promise<void> {
    return this.client.put<void>(`/partner/clients/${id}`, data);
  }

  /** Delete a client. Its keys and senders stay in the workspace, just unlinked. */
  deleteClient(id: string): Promise<void> {
    return this.client.delete(`/partner/clients/${id}`);
  }

  /** Pause all sends for the client without revoking its keys */
  suspendClient(id: string, reason?: string): Promise<void> {
    return this.client.post<void>(`/partner/clients/${id}/suspend`, reason !== undefined ? { reason } : {});
  }

  /** Resume sends for a suspended client */
  resumeClient(id: string): Promise<void> {
    return this.client.post<void>(`/partner/clients/${id}/resume`, {});
  }

  /** Give (positive) or remove (negative) SMS from the client's allocated balance. Returns the new balance. */
  allocate(id: string, amount: number, note?: string): Promise<PartnerClientAllocationResponse> {
    const body: { amount: number; note?: string } = { amount };
    if (note !== undefined) body.note = note;
    return this.client.post<PartnerClientAllocationResponse>(`/partner/clients/${id}/allocations`, body);
  }

  /** Create an SMS-only API key linked to the client. The full key is returned only once. */
  createClientKey(id: string, name?: string): Promise<CreatedPartnerClientKey> {
    return this.client.post<CreatedPartnerClientKey>(`/partner/clients/${id}/keys`, name !== undefined ? { name } : {});
  }

  /** Revoke one of the client's API keys */
  revokeClientKey(id: string, keyId: string): Promise<void> {
    return this.client.delete(`/partner/clients/${id}/keys/${keyId}`);
  }

  /** Create (or rotate) the client's read-only portal link. The previous link stops working. */
  enablePortal(id: string): Promise<PartnerClientPortalResponse> {
    return this.client.post<PartnerClientPortalResponse>(`/partner/clients/${id}/portal`, {});
  }

  /** Disable the client's portal link */
  disablePortal(id: string): Promise<void> {
    return this.client.delete(`/partner/clients/${id}/portal`);
  }

  /** Monthly statement for a client (JSON). `period` is `yyyy-MM`; defaults to the current month. */
  getStatement(id: string, period?: string): Promise<PartnerClientStatement> {
    const query: Record<string, string> = { format: "json" };
    if (period) query.period = period;
    return this.client.get<PartnerClientStatement>(`/partner/clients/${id}/statement`, query);
  }

  /**
   * Import clients from a CSV (max 2 MB). Header must include `name` (or `nome`);
   * optional columns: contactName, contactEmail/email, contactPhone/phone/telefone,
   * monthlySmsLimit/limit/limite, notes/notas. Separator `,` or `;`.
   *
   * @param csv CSV text or a Blob/File
   */
  importClients(csv: string | Blob, fileName = "clients.csv"): Promise<PartnerClientImportResult> {
    const blob = typeof csv === "string" ? new Blob([csv], { type: "text/csv" }) : csv;
    const form = new FormData();
    form.append("file", blob, fileName);
    return this.client.postForm<PartnerClientImportResult>("/partner/clients/import", form);
  }

  /** Link an API key to a client, or unlink it with `null` */
  assignKey(keyId: string, clientId: string | null): Promise<void> {
    return this.client.put<void>(`/partner/keys/${keyId}/client`, { clientId });
  }

  /** Link a sender ID to a client, or unlink it with `null` */
  assignSender(senderId: string, clientId: string | null): Promise<void> {
    return this.client.put<void>(`/partner/senders/${senderId}/client`, { clientId });
  }
}
