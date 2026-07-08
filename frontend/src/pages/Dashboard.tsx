import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  DollarSign,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Zap,
} from "lucide-react";
import { api } from "../api";
import { ActivityChart, PipelineChart, UsageBar } from "../components/charts/DashboardCharts";
import MetricCard, { ScoreRing } from "../components/MetricCard";
import type { DashboardStats } from "../types";
import { capitalize, statusColor } from "../utils";
import { formatAmount } from "../utils/payments";

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboard().then(setStats).finally(() => setLoading(false));
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-10 w-64 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const sub = stats.subscription;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-indigo-400">{greeting()}, Priya</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            Hiring Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/jobs" className="btn-secondary">
            <Briefcase className="h-4 w-4" />
            Manage Jobs
          </Link>
          <Link to="/pricing" className="btn-primary">
            <Zap className="h-4 w-4" />
            Upgrade
          </Link>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Open Positions"
          value={stats.open_jobs}
          icon={Briefcase}
          trend={12}
          accent="from-indigo-500/10 to-transparent"
        />
        <MetricCard
          label="Total Candidates"
          value={stats.total_candidates}
          icon={Users}
          trend={8}
          accent="from-cyan-500/10 to-transparent"
        />
        <MetricCard
          label="Shortlisted"
          value={stats.shortlisted}
          icon={UserCheck}
          trend={stats.shortlisted > 0 ? 15 : 0}
          accent="from-emerald-500/10 to-transparent"
        />
        <MetricCard
          label="Avg Match Score"
          value={`${stats.avg_screening_score}%`}
          icon={TrendingUp}
          trend={5}
          accent="from-amber-500/10 to-transparent"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card xl:col-span-2 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Weekly Activity</h2>
              <p className="text-xs text-slate-500">Screenings & new candidates</p>
            </div>
          </div>
          <ActivityChart data={stats.weekly_activity} />
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Revenue</h2>
              <p className="text-xs text-slate-500">Month to date</p>
            </div>
            <DollarSign className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="text-4xl font-bold tracking-tight text-white">
            {stats.revenue_mtd > 0 ? formatAmount(stats.revenue_mtd, "INR") : "₹0"}
          </p>
          <div className="mt-6 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Hire Rate</span>
              <span className="font-semibold text-emerald-400">{stats.hire_rate}%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Interviewed</span>
              <span className="font-semibold text-white">{stats.interviewed}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Hired</span>
              <span className="font-semibold text-white">{stats.hired}</span>
            </div>
          </div>
          <Link to="/billing" className="btn-secondary mt-6 w-full text-xs">
            View Billing
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Hiring Pipeline</h2>
              <p className="text-xs text-slate-500">Candidate funnel by stage</p>
            </div>
            <Target className="h-5 w-5 text-indigo-400" />
          </div>
          <PipelineChart pipeline={stats.pipeline} />
        </div>

        {sub && (
          <div className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">Plan Usage</h2>
                <p className="text-xs capitalize text-slate-500">{sub.plan_name} Plan</p>
              </div>
              <span className={`badge capitalize ${
                sub.plan === "enterprise" ? "bg-amber-500/20 text-amber-300" :
                sub.plan === "pro" ? "bg-indigo-500/20 text-indigo-300" :
                "bg-slate-700 text-slate-300"
              }`}>{sub.plan}</span>
            </div>
            <div className="space-y-4">
              <UsageBar label="Job Postings" used={sub.jobs_used} limit={sub.jobs_limit} pct={sub.jobs_pct} />
              <UsageBar label="AI Screenings" used={sub.screenings_used} limit={sub.screenings_limit} pct={sub.screenings_pct} />
              <UsageBar label="AI Interviews" used={sub.interviews_used} limit={sub.interviews_limit} pct={sub.interviews_pct} />
            </div>
            {sub.plan === "free" && (
              <Link to="/pricing" className="btn-primary mt-6 w-full text-xs">
                Upgrade for More
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-white">Top Ranked Candidates</h2>
            <p className="text-xs text-slate-500">AI-ranked by job fit score</p>
          </div>
          <Link to="/jobs" className="btn-ghost text-xs">
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {stats.top_candidates.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Upload resumes to start AI screening</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.04] text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3">Rank</th>
                  <th className="px-6 py-3">Candidate</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Score</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {stats.top_candidates.map((c, i) => (
                  <tr key={c.id} className="border-b border-white/[0.03] transition hover:bg-white/[0.02]">
                    <td className="px-6 py-4">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-xs font-bold text-indigo-300">
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-white">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-400">{c.job_title}</td>
                    <td className="px-6 py-4">
                      <ScoreRing score={c.ranking_score || c.screening_score} size={40} />
                    </td>
                    <td className="px-6 py-4">
                      <span className={`badge ${statusColor(c.status)}`}>{capitalize(c.status)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <Link to={`/candidates/${c.id}`} className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
