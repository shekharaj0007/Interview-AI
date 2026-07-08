import type { CandidateStatus } from "./types";

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    new: "bg-slate-700 text-slate-200",
    screening: "bg-amber-500/20 text-amber-300",
    shortlisted: "bg-emerald-500/20 text-emerald-300",
    interviewed: "bg-brand-500/20 text-brand-200",
    rejected: "bg-red-500/20 text-red-300",
    hired: "bg-teal-500/20 text-teal-300",
    open: "bg-emerald-500/20 text-emerald-300",
    closed: "bg-slate-700 text-slate-400",
    draft: "bg-amber-500/20 text-amber-300",
  };
  return map[status] || "bg-slate-700 text-slate-300";
}

export function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-amber-400";
  return "text-red-400";
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const statusOptions: CandidateStatus[] = [
  "new",
  "screening",
  "shortlisted",
  "interviewed",
  "rejected",
  "hired",
];
