import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle, CreditCard, Receipt, Zap } from "lucide-react";
import { api } from "../api";
import { UsageBar } from "../components/charts/DashboardCharts";
import type { PaymentRecord, SubscriptionUsage } from "../types";
import { formatAmount } from "../utils/payments";

export default function Billing() {
  const [subscription, setSubscription] = useState<SubscriptionUsage | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [params] = useSearchParams();
  const success = params.get("success");

  useEffect(() => {
    Promise.all([api.getSubscription(), api.getPayments()]).then(([s, p]) => {
      setSubscription(s);
      setPayments(p);
    });
  }, [success]);

  if (!subscription) {
    return <div className="skeleton h-64 rounded-2xl" />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <CheckCircle className="h-5 w-5 text-emerald-400" />
          <div>
            <p className="font-semibold text-emerald-300">Payment successful!</p>
            <p className="text-sm text-emerald-400/80">Your {subscription.plan_name} plan is now active.</p>
          </div>
        </div>
      )}

      <header>
        <h1 className="text-3xl font-bold tracking-tight text-white">Billing & Subscription</h1>
        <p className="mt-1 text-slate-400">Manage your plan, usage, and payment history</p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-500/20 p-3">
              <CreditCard className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Current Plan</p>
              <p className="text-xl font-bold capitalize text-white">{subscription.plan_name}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className={`badge capitalize ${
              subscription.status === "active" ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-700 text-slate-300"
            }`}>{subscription.status}</span>
            {subscription.expires_at && (
              <span className="text-xs text-slate-500">
                Renews {new Date(subscription.expires_at).toLocaleDateString("en-IN")}
              </span>
            )}
          </div>
          {subscription.plan !== "enterprise" && (
            <Link to="/pricing" className="btn-primary mt-6 w-full">
              <Zap className="h-4 w-4" />
              Upgrade Plan
            </Link>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-white">Usage This Period</h2>
          <div className="space-y-4">
            <UsageBar label="Jobs" used={subscription.jobs_used} limit={subscription.jobs_limit} pct={subscription.jobs_pct} />
            <UsageBar label="Screenings" used={subscription.screenings_used} limit={subscription.screenings_limit} pct={subscription.screenings_pct} />
            <UsageBar label="Interviews" used={subscription.interviews_used} limit={subscription.interviews_limit} pct={subscription.interviews_pct} />
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-4">
          <Receipt className="h-5 w-5 text-slate-400" />
          <h2 className="font-semibold text-white">Payment History</h2>
        </div>
        {payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No payments yet</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.04] text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Plan</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Provider</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-white/[0.03]">
                  <td className="px-6 py-4 text-slate-300">
                    {new Date(p.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-6 py-4 capitalize text-white">{p.plan}</td>
                  <td className="px-6 py-4 font-medium text-white">
                    {formatAmount(p.amount, p.currency)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`badge ${
                      p.status === "captured" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                    }`}>{p.status}</span>
                  </td>
                  <td className="px-6 py-4 capitalize text-slate-400">{p.provider || "razorpay"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
