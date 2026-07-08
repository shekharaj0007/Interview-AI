import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeeklyActivity } from "../../types";

const tooltipStyle = {
  background: "#0d1424",
  border: "1px solid rgba(148,163,184,0.15)",
  borderRadius: 12,
  fontSize: 12,
};

export function ActivityChart({ data }: { data: WeeklyActivity[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="screenGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="candGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="screenings" stroke="#6366f1" fill="url(#screenGrad)" strokeWidth={2} name="Screenings" />
        <Area type="monotone" dataKey="candidates" stroke="#22d3ee" fill="url(#candGrad)" strokeWidth={2} name="Candidates" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function PipelineChart({ pipeline }: { pipeline: Record<string, number> }) {
  const stages = [
    { key: "new", label: "Applied", color: "#64748b" },
    { key: "screening", label: "Screening", color: "#f59e0b" },
    { key: "shortlisted", label: "Shortlisted", color: "#10b981" },
    { key: "interviewed", label: "Interviewed", color: "#6366f1" },
    { key: "hired", label: "Hired", color: "#14b8a6" },
    { key: "rejected", label: "Rejected", color: "#ef4444" },
  ];
  const data = stages.map((s) => ({
    name: s.label,
    count: pipeline[s.key] || 0,
    fill: s.color,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="count" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function UsageBar({ label, used, limit, pct }: { label: string; used: number; limit: number; pct: number }) {
  const unlimited = limit < 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="font-medium text-slate-300">
          {used}{unlimited ? "" : ` / ${limit}`}
          {unlimited && <span className="ml-1 text-emerald-400">∞</span>}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-800/80">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-brand-500"
          }`}
          style={{ width: unlimited ? "8%" : `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}
