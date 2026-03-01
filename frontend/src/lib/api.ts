import { API_BASE } from "./utils";
import type { Case, CaseSummary, GeminiModel } from "@/types";

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
  return res.json();
}

export const api = {
  listCases: () => request<CaseSummary[]>("/api/cases/"),
  createCase: (title: string, description = "") =>
    request<Case>("/api/cases/", {
      method: "POST",
      body: JSON.stringify({ title, description }),
    }),
  getCase: (id: string) => request<Case>(`/api/cases/${id}`),
  getActiveCase: () => request<Case>("/api/cases/active"),
  activateCase: (id: string) =>
    request<{ status: string }>(`/api/cases/${id}/activate`, { method: "POST" }),
  deleteCase: (id: string) =>
    request<{ status: string }>(`/api/cases/${id}`, { method: "DELETE" }),
  health: () => request<{ status: string; agent: string }>("/api/health"),
  getModels: () =>
    request<{ models: GeminiModel[]; default: string }>("/api/models"),
};
