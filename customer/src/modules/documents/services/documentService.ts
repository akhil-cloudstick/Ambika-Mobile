import { File, Paths } from "expo-file-system";

import { apiUrl, resolveAssetUrl } from "@/common/services/httpClient";
import { getToken } from "@/common/services/tokenStorage";

import type { StatementDownloadInfo } from "@/modules/documents/types/document-types";

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getToken();
  const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

// Keeps the URL's real extension: staff-uploaded documents aren't guaranteed to be PDFs.
function extname(url: string): string {
  const match = /\.[a-zA-Z0-9]{2,4}(?:\?|$)/.exec(url);
  return match ? match[0].replace(/\?$/, "") : "";
}

// GET /customer/loans/:id/statement returns a raw PDF, so callers download it directly instead of via apiRequest.
export async function getStatementDownloadInfo(loanId: number): Promise<StatementDownloadInfo> {
  return { url: apiUrl(`/loans/${loanId}/statement`), headers: await authHeaders() };
}

export async function downloadStatement(loanId: number, loanNumber: string): Promise<File> {
  const { url, headers } = await getStatementDownloadInfo(loanId);
  const destination = new File(Paths.cache, `statement-${loanNumber || loanId}.pdf`);
  return File.downloadFileAsync(url, destination, { headers, idempotent: true });
}

// The branch's printable pledge slip and indemnity bond, for a loan whose signed copies aren't uploaded yet.
export async function downloadPledgeSlip(loanId: number, loanNumber: string): Promise<File> {
  const destination = new File(Paths.cache, `pledge-slip-${loanNumber || loanId}.pdf`);
  return File.downloadFileAsync(apiUrl(`/loans/${loanId}/pledge-slip`), destination, { headers: await authHeaders(), idempotent: true });
}

export async function downloadIndemnityBond(loanId: number, loanNumber: string): Promise<File> {
  const destination = new File(Paths.cache, `indemnity-bond-${loanNumber || loanId}.pdf`);
  return File.downloadFileAsync(apiUrl(`/loans/${loanId}/indemnity-bond/pdf`), destination, { headers: await authHeaders(), idempotent: true });
}

// Upload URLs come back root-relative (/uploads/…) and are served only with the owning customer's token.
export async function downloadUpload(url: string, name: string): Promise<File> {
  const absolute = resolveAssetUrl(url) ?? url;
  const destination = new File(Paths.cache, `${name}${extname(absolute)}`);
  return File.downloadFileAsync(absolute, destination, { headers: await authHeaders(), idempotent: true });
}
