import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowRight, CheckCircle, RotateCcw, TrendingUp } from "lucide-react";
import { mockApi } from "../api/mockInterview";
import StudentLayout from "../components/StudentLayout";
import type { MockSession } from "../mock-types";

function ScoreRing({ score, label }: { score: number; label: string }) {
  const color = score >= 80 ? "#34d399" : score >= 60 ? "#fbbf24" : "#f87171";
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg width="88" height="88" className="-rotate-90">
          <circle cx="44" cy="44" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
          <circle
            cx="44" cy="44" r={radius} fill="none" stroke={color} strokeWidth="6"
            strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xl font-bold" style={{ color }}>
          {Math.round(score)}
        </span>
      </div>
      <p className="mt-2 text-xs font-medium text-slate-400">{label}</p>
    </div>
  );
}

export default function Results() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [session, setSession] = useState<MockSession | null>(
    (location.state as { session?: MockSession })?.session || null
  );

  useEffect(() => {
    if (!session && id) {
      mockApi.getSession(Number(id)).then(setSession);
    }
  }, [id, session]);

  if (!session) {
    return (
      <StudentLayout>
        <div className="flex h-64 items-center justify-center text-slate-500">Loading results...</div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="text-center">
        <CheckCircle className="mx-auto h-12 w-12 text-emerald-400" />
        <h1 className="mt-4 text-3xl font-bold">Interview Complete!</h1>
        <p className="mt-2 text-slate-400">
          Great job, {session.student_name}. Here's your performance scorecard.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <ScoreRing score={session.technical_score} label="Technical" />
        <ScoreRing score={session.communication_score} label="Communication" />
        <ScoreRing score={session.overall_score} label="Overall" />
      </div>

      <div className="mt-8 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6">
        <h2 className="flex items-center gap-2 font-semibold">
          <TrendingUp className="h-5 w-5 text-violet-400" />
          AI Feedback
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{session.ai_feedback}</p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
          <h3 className="text-sm font-semibold text-emerald-400">Strengths</h3>
          <p className="mt-2 text-sm text-slate-300">{session.strengths}</p>
        </div>
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
          <h3 className="text-sm font-semibold text-red-400">Areas to Improve</h3>
          <p className="mt-2 text-sm text-slate-300">{session.weaknesses}</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-6">
        <h2 className="font-semibold text-violet-300">Improvement Plan</h2>
        <pre className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
          {session.improvement_plan}
        </pre>
      </div>

      {session.turns.length > 0 && (
        <div className="mt-8 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6">
          <h2 className="font-semibold">Question-by-Question Review</h2>
          <div className="mt-4 space-y-4">
            {session.turns.map((t) => (
              <div key={t.id} className="rounded-xl border border-white/[0.04] bg-white/[0.02] p-4">
                <p className="text-xs font-bold text-violet-400">Q{t.turn_number} · Score: {Math.round(t.answer_score)}%</p>
                <p className="mt-1 text-sm font-medium text-white">{t.question}</p>
                <p className="mt-2 text-sm text-slate-400"><span className="text-slate-500">Your answer:</span> {t.answer}</p>
                <p className="mt-2 text-sm text-emerald-300/80">{t.ai_feedback}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link
          to="/setup"
          className="inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-500"
        >
          <RotateCcw className="h-4 w-4" />
          Practice Again
        </Link>
        <Link to="/" className="inline-flex items-center gap-2 rounded-2xl border border-white/10 px-6 py-3 font-medium text-slate-300 hover:bg-white/5">
          Back to Home
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </StudentLayout>
  );
}
