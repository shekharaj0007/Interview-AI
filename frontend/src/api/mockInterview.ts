import type { AnswerResult, MockSession, StartInterviewPayload } from "../mock-types";

const BASE = "/api/mock-interview";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const mockApi = {
  start: (data: StartInterviewPayload) =>
    request<MockSession>("/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  submitAnswer: (sessionId: number, answer: string) =>
    request<AnswerResult>(`/${sessionId}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    }),

  getSession: (sessionId: number) => request<MockSession>(`/${sessionId}`),
};
