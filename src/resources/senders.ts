import type { CastBrickClient } from "../client.js";
import type {
  CreateSmsSenderRequest,
  SenderDocument,
  SenderDocumentFile,
  SmsSender,
  UpdateSmsSenderRequest,
} from "../types.js";

const DOCUMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

function contentTypeFor(fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return DOCUMENT_TYPES[ext] ?? "application/octet-stream";
}

function fileNameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // fall through to the plain filename
    }
  }
  const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/i.exec(header);
  if (!plain) return null;
  return (plain[2] ?? plain[1]).trim();
}

/**
 * Sender IDs: request, track and manage the sender names your SMS are sent from.
 *
 * New requests start as `Pending` and are reviewed by CastBrick; you are notified
 * through the `SenderApproved` / `SenderRejected` webhook events, or can poll `get(id)`.
 * Partner accounts can request a sender on behalf of a client with `partnerClientId`.
 */
export class SendersResource {
  constructor(private readonly client: CastBrickClient) {}

  /** List all Sender IDs of the account (newest first) */
  list(): Promise<SmsSender[]> {
    return this.client.get<SmsSender[]>("/sms/senders");
  }

  /** Get one Sender ID — use it to track a request (`status`, `rejectionReason`). 404 `Sender.NotFound`. */
  get(id: string): Promise<SmsSender> {
    return this.client.get<SmsSender>(`/sms/senders/${id}`);
  }

  /**
   * Request a new Sender ID. Returns the new sender's id; it starts as `Pending`.
   *
   * Errors (400): `Sender.Required`, `Sender.InvalidFormat`, `SenderIdAlreadyExists`,
   * or a partner client error when `partnerClientId` is not one of your clients.
   */
  create(data: CreateSmsSenderRequest): Promise<string> {
    return this.client.post<string>("/sms/senders", data);
  }

  /** Update a Sender ID. Renaming it sends the request back to `Pending`. Returns `true`. */
  update(id: string, data: UpdateSmsSenderRequest): Promise<boolean> {
    return this.client.put<boolean>(`/sms/senders/${id}`, data);
  }

  /** Delete a Sender ID */
  delete(id: string): Promise<void> {
    return this.client.delete(`/sms/senders/${id}`);
  }

  /**
   * Attach a supporting document to a Sender ID request (PDF, PNG or JPEG, up to 5 MB, max 5 per sender).
   *
   * @param file A Blob/File, or raw bytes (`Uint8Array` / `ArrayBuffer`, e.g. from `fs.readFile`).
   * @param fileName Defaults to the File's name, or `"document.pdf"`. When the data has no
   *   type, the content type is inferred from the extension (`.pdf`, `.png`, `.jpg`, `.jpeg`).
   */
  uploadDocument(id: string, file: Blob | ArrayBuffer | Uint8Array, fileName?: string): Promise<SenderDocument> {
    const name = fileName ?? (typeof File !== "undefined" && file instanceof File ? file.name : undefined) ?? "document.pdf";
    let blob: Blob;
    if (file instanceof Blob) {
      blob = file.type ? file : new Blob([file], { type: contentTypeFor(name) });
    } else {
      blob = new Blob([file as BlobPart], { type: contentTypeFor(name) });
    }
    const form = new FormData();
    form.append("file", blob, name);
    return this.client.postForm<SenderDocument>(`/sms/senders/${id}/documents`, form);
  }

  /** List the documents attached to a Sender ID request */
  listDocuments(id: string): Promise<SenderDocument[]> {
    return this.client.get<SenderDocument[]>(`/sms/senders/${id}/documents`);
  }

  /** Download a document. Returns the content as a Blob plus its content type and file name. */
  async downloadDocument(docId: string): Promise<SenderDocumentFile> {
    const res = await this.client.getRaw(`/sms/senders/documents/${docId}`);
    const content = await res.blob();
    return {
      content,
      contentType: res.headers.get("content-type") ?? content.type,
      fileName: fileNameFromDisposition(res.headers.get("content-disposition")),
    };
  }

  /** Delete a document */
  deleteDocument(docId: string): Promise<void> {
    return this.client.delete(`/sms/senders/documents/${docId}`);
  }
}
