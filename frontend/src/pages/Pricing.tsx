import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Crown, Sparkles, Zap } from "lucide-react";
import { api } from "../api";
import type { Plan, SubscriptionUsage } from "../types";
import { initiatePayment } from "../utils/payments";

export default function Pricing() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionUsage | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [currency, setCurrency] = useState<"inr" | "usd">("inr");
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getPlans(), api.getSubscription()])
      .then(([p, s]) => {
        setPlans(p);
        setSubscription(s);
      });
  }, []);

  const handleSubscribe = async (planId: string) => {
    if (planId === "free") return;
    setLoading(planId);
    try {
      const provider = currency === "inr" ? "razorpay" : "stripe";
      await initiatePayment(planId as "pro" | "enterprise", provider);
      navigate("/billing?success=1");
    } catch (e) {
      if ((e as Error).message !== "Payment cancelled") {
        alert((e as Error).message || "Payment failed");
      }
    } finally {
      setLoading(null);
    }
  };

  const icons: Record<string, typeof Zap> = {
    free: Sparkles,
    pro: Zap,
    enterprise: Crown,
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <header className="text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">Pricing</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-white">
          Monetize your hiring pipeline
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-400">
          Start free, scale with Pro, or go unlimited with Enterprise. Payments via Razorpay (India) or Stripe (Global).
        </p>

        <div className="mt-6 inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
          {(["inr", "usd"] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCurrency(c)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                currency === c ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              {c === "inr" ? "₹ INR" : "$ USD"}
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => {
          const Icon = icons[plan.id] || Sparkles;
          const isCurrent = subscription?.plan === plan.id;
          const price = currency === "inr" ? plan.price_inr_display : plan.price_usd_display;

          return (
            <div
              key={plan.id}
              className={`card relative flex flex-col p-8 ${
                plan.popular ? "ring-2 ring-indigo-500/50 shadow-lg shadow-indigo-500/10" : ""
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  Most Popular
                </span>
              )}

              <div className="mb-6 flex items-center gap-3">
                <div className={`rounded-xl p-2.5 ${plan.popular ? "bg-indigo-500/20" : "bg-white/5"}`}>
                  <Icon className={`h-5 w-5 ${plan.popular ? "text-indigo-400" : "text-slate-400"}`} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  {isCurrent && (
                    <span className="text-[11px] font-medium text-emerald-400">Current plan</span>
                  )}
                </div>
              </div>

              <div className="mb-6">
                <span className="text-4xl font-bold text-white">{price}</span>
                {plan.price_inr > 0 && (
                  <span className="text-sm text-slate-500"> / month</span>
                )}
              </div>

              <ul className="mb-8 flex-1 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.id)}
                disabled={isCurrent || plan.id === "free" || !!loading}
                className={`w-full py-3 text-sm font-semibold ${
                  plan.popular ? "btn-primary" : "btn-secondary"
                }`}
              >
                {loading === plan.id
                  ? "Processing..."
                  : isCurrent
                  ? "Current Plan"
                  : plan.id === "free"
                  ? "Free Forever"
                  : `Subscribe — ${price}/mo`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="card p-6 text-center">
        <p className="text-sm text-slate-400">
          <strong className="text-white">Demo mode:</strong> Without Razorpay/Stripe keys, payments simulate successfully.
          Add keys to <code className="rounded bg-white/5 px-1.5 py-0.5 text-indigo-300">backend/.env</code> for live checkout.
        </p>
      </div>
    </div>
  );
}
