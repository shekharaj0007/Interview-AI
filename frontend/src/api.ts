import type {
  Candidate,
  CreateOrderResponse,
  DashboardStats,
  Interview,
  Job,
  PaymentRecord,
  Plan,
  SubscriptionUsage,
} from "./types";

const BASE = "/api";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  getDashboard: () => request<DashboardStats>("/dashboard/stats"),

  getJobs: () => request<Job[]>("/jobs"),
  getJob: (id: number) => request<Job>(`/jobs/${id}`),
  createJob: (data: Partial<Job>) =>
    request<Job>("/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  deleteJob: (id: number) =>
    request<{ message: string }>(`/jobs/${id}`, { method: "DELETE" }),

  getCandidates: (jobId: number) =>
    request<Candidate[]>(`/candidates/job/${jobId}`),
  getCandidate: (id: number) => request<Candidate>(`/candidates/${id}`),
  uploadResume: (jobId: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Candidate>(`/candidates/job/${jobId}/upload`, {
      method: "POST",
      body: form,
    });
  },
  screenCandidate: (id: number) =>
    request(`/candidates/${id}/screen`, { method: "POST" }),
  rankCandidates: (jobId: number) =>
    request(`/candidates/job/${jobId}/rank`, { method: "POST" }),
  updateCandidateStatus: (id: number, status: string) =>
    request<Candidate>(`/candidates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }),

  getInterviewQuestions: (candidateId: number) =>
    request<{ questions: string }>(`/interviews/candidate/${candidateId}/questions`),
  conductInterview: (candidateId: number, transcript: string) =>
    request<Interview>(`/interviews/candidate/${candidateId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
    }),
  getInterviews: (candidateId: number) =>
    request<Interview[]>(`/interviews/candidate/${candidateId}`),

  getPlans: () => request<Plan[]>("/billing/plans"),
  getSubscription: () => request<SubscriptionUsage>("/billing/subscription"),
  createOrder: (plan: string, provider: string) =>
    request<CreateOrderResponse>("/billing/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan, provider }),
    }),
  verifyPayment: (data: {
    order_id: string;
    payment_id: string;
    signature: string;
    plan: string;
  }) =>
    request("/billing/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  getPayments: () => request<PaymentRecord[]>("/billing/payments"),
};
