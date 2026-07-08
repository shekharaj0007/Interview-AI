import { Link, useLocation } from "react-router-dom";
import {
  Briefcase,
  CreditCard,
  LayoutDashboard,
  Sparkles,
  Tag,
  Users,
  Zap,
} from "lucide-react";
import type { SubscriptionUsage } from "../types";

const nav = [
  { section: "Overview", items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }] },
  {
    section: "Hiring",
    items: [
      { to: "/jobs", label: "Jobs", icon: Briefcase },
    ],
  },
  {
    section: "Billing",
    items: [
      { to: "/pricing", label: "Pricing", icon: Tag },
      { to: "/billing", label: "Billing", icon: CreditCard },
    ],
  },
];

const planBadge: Record<string, string> = {
  free: "bg-slate-700/80 text-slate-300",
  pro: "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/30",
  enterprise: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30",
};

interface Props {
  children: React.ReactNode;
  subscription?: SubscriptionUsage | null;
}

export default function Layout({ children, subscription }: Props) {
  const location = useLocation();
  const plan = subscription?.plan || "free";

  return (
    <div className="min-h-screen grid-bg">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 h-96 w-96 rounded-full bg-indigo-600/8 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-cyan-600/6 blur-3xl" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-30 flex w-[260px] flex-col border-r border-white/[0.06] bg-[#070b14]/95 backdrop-blur-2xl">
        <div className="flex h-[72px] items-center gap-3 border-b border-white/[0.06] px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-lg shadow-indigo-500/25">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-[15px] font-bold tracking-tight text-white">HireAI</p>
            <p className="text-[11px] font-medium text-slate-500">Recruitment SaaS</p>
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto p-4">
          {nav.map(({ section, items }) => (
            <div key={section}>
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-600">{section}</p>
              <div className="space-y-0.5">
                {items.map(({ to, label, icon: Icon }) => {
                  const active = location.pathname === to;
                  return (
                    <Link
                      key={to}
                      to={to}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                        active
                          ? "bg-indigo-500/15 text-indigo-200 shadow-sm ring-1 ring-indigo-500/20"
                          : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? "text-indigo-400" : ""}`} />
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {plan === "free" && (
          <div className="mx-4 mb-4 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
            <div className="flex items-center gap-2 text-indigo-300">
              <Zap className="h-4 w-4" />
              <span className="text-xs font-semibold">Upgrade to Pro</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Unlock 500 screenings & advanced analytics</p>
            <Link to="/pricing" className="btn-primary mt-3 w-full py-2 text-xs">
              View Plans
            </Link>
          </div>
        )}

        <div className="border-t border-white/[0.06] p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3 ring-1 ring-white/[0.04]">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500/30 to-purple-500/30">
              <Users className="h-4 w-4 text-indigo-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">Priya Sharma</p>
              <p className="truncate text-[11px] text-slate-500">TechHire Solutions</p>
            </div>
            <span className={`badge shrink-0 capitalize ${planBadge[plan]}`}>{plan}</span>
          </div>
        </div>
      </aside>

      <div className="relative ml-[260px] min-h-screen">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-white/[0.06] bg-[#070b14]/80 px-8 backdrop-blur-xl">
          <div />
          <div className="flex items-center gap-3">
            <Link to="/pricing" className="btn-ghost hidden sm:inline-flex">
              <Tag className="h-4 w-4" />
              Pricing
            </Link>
            {plan !== "enterprise" && (
              <Link to="/pricing" className="btn-primary py-2 text-xs">
                <Zap className="h-3.5 w-3.5" />
                Upgrade Plan
              </Link>
            )}
          </div>
        </header>
        <main className="p-8">{children}</main>
      </div>
    </div>
  );
}
