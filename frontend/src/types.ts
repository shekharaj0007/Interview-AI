export type JobStatus = "open" | "closed" | "draft";
export type CandidateStatus =
  | "new"
  | "screening"
  | "shortlisted"
  | "interviewed"
  | "rejected"
  | "hired";

export interface Job {
  id: number;
  recruiter_id: number;
  title: string;
  department: string;
  description: string;
  requirements: string;
  status: JobStatus;
  created_at: string;
  candidate_count: number;
}

export interface Candidate {
  id: number;
  job_id: number;
  name: string;
  email: string;
  phone: string;
  resume_filename: string;
  skills: string;
  experience_years: number;
  status: CandidateStatus;
  screening_score: number;
  ranking_score: number;
  ai_summary: string;
  screening_notes: string;
  strengths: string;
  weaknesses: string;
  created_at: string;
  job_title: string;
}

export interface Interview {
  id: number;
  candidate_id: number;
  questions: string;
  transcript: string;
  ai_feedback: string;
  technical_score: number;
  communication_score: number;
  overall_score: number;
  recommendation: string;
  created_at: string;
}

export interface DashboardStats {
  total_jobs: number;
  open_jobs: number;
  total_candidates: number;
  shortlisted: number;
  interviewed: number;
  hired: number;
  rejected: number;
  avg_screening_score: number;
  hire_rate: number;
  top_candidates: Candidate[];
  pipeline: Record<string, number>;
  weekly_activity: WeeklyActivity[];
  subscription?: SubscriptionUsage;
  recent_payments: PaymentRecord[];
  revenue_mtd: number;
}

export type PlanId = "free" | "pro" | "enterprise";

export interface Plan {
  id: PlanId;
  name: string;
  price_inr: number;
  price_usd: number;
  price_inr_display: string;
  price_usd_display: string;
  interval: string;
  jobs_limit: number;
  screenings_limit: number;
  interviews_limit: number;
  features: string[];
  popular?: boolean;
}

export interface SubscriptionUsage {
  plan: PlanId;
  plan_name: string;
  status: string;
  expires_at?: string;
  jobs_used: number;
  jobs_limit: number;
  screenings_used: number;
  screenings_limit: number;
  interviews_used: number;
  interviews_limit: number;
  jobs_pct: number;
  screenings_pct: number;
  interviews_pct: number;
}

export interface PaymentRecord {
  id: number;
  amount: number;
  currency: string;
  plan: string;
  status: string;
  provider?: string;
  created_at: string;
}

export interface CreateOrderResponse {
  provider: string;
  order_id?: string;
  session_id?: string;
  checkout_url?: string;
  amount?: number;
  currency?: string;
  key_id?: string;
  plan: string;
  plan_name?: string;
  mock?: boolean;
}

export interface WeeklyActivity {
  date: string;
  label: string;
  screenings: number;
  candidates: number;
}
