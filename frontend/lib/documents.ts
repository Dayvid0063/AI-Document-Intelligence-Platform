import api from "./api";
import { Document, DocumentListResponse } from "@/types/document";
import { UsageSummary, AuditLogResponse } from "@/types/usage";

export const documentService = {
  async upload(file: File, onProgress?: (percent: number) => void): Promise<Document> {
    const formData = new FormData();
    formData.append("file", file);

    const { data } = await api.post<Document>("/api/v1/documents/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });
    return data;
  },

  async list(): Promise<DocumentListResponse> {
    const { data } = await api.get<DocumentListResponse>("/api/v1/documents/");
    return data;
  },

  async getById(id: string): Promise<Document> {
    const { data } = await api.get<Document>(`/api/v1/documents/${id}`);
    return data;
  },

  async process(id: string): Promise<Document> {
    const { data } = await api.post<Document>(`/api/v1/documents/${id}/process`);
    return data;
  },

  async analyze(id: string): Promise<Document> {
    const { data } = await api.post<Document>(`/api/v1/documents/${id}/analyze`);
    return data;
  },

  async embed(id: string): Promise<Document> {
    const { data } = await api.post<Document>(`/api/v1/documents/${id}/embed`);
    return data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/v1/documents/${id}`);
  },

  async exportAllCsv(): Promise<void> {
    await downloadExport("/api/v1/export/csv", "docintel_export.csv");
  },

  async exportAllExcel(): Promise<void> {
    await downloadExport("/api/v1/export/excel", "docintel_export.xlsx");
  },

  async getUsage(): Promise<UsageSummary> {
    const { data } = await api.get<UsageSummary>("/api/v1/usage/");
    return data;
  },

  async getAuditLogs(limit = 20): Promise<AuditLogResponse> {
    const { data } = await api.get<AuditLogResponse>(`/api/v1/audit/?limit=${limit}`);
    return data;
  },
};

/**
 * Download an export as a file.
 *
 * Goes through the shared `api` instance so the JWT comes from the request
 * interceptor -- the single place that knows where the token is stored, and
 * the same path every other authenticated call uses. A previous version read
 * localStorage("access_token") directly: a key nothing ever writes, since
 * zustand persists auth under "docintel-auth". Every bulk export therefore
 * sent `Bearer null`, got a 401, and failed silently in the caller's catch.
 */
async function downloadExport(url: string, defaultFilename: string): Promise<void> {
  const { data, headers } = await api.get<Blob>(url, { responseType: "blob" });

  // Backend sets a timestamped filename in Content-Disposition; prefer it.
  const disposition = headers["content-disposition"] as string | undefined;
  const match = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const filename = match?.[1] ? decodeURIComponent(match[1].trim()) : defaultFilename;

  const href = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}
