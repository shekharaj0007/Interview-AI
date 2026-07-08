import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Brain,
  MessageSquare,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { api } from "../api";
import { ScoreRing } from "../components/StatCard";
import type { Candidate, Interview } from "../types";
import { capitalize, scoreColor, statusColor, statusOptions } from "../utils";

export default function CandidateDetail() {
  const { id } = useParams<{ id: string }>();
  const candidateId = Number(id);

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [questions, setQuestions] = useState("");
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = async () => {
    const [c, iv] = await Promise.all([
      api.getCandidate(candidateId),
      api.getInterviews(candidateId),
    ]);
    setCandidate(c);
    setInterviews(iv);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [candidateId]);

  const handleScreen = async () => {
    setActionLoading("screen");
    try {
      await api.screenCandidate(candidateId);
      await load();
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadQuestions = async () => {
    setActionLoading("questions");
    try {
      const res = await api.getInterviewQuestions(candidateId);
      setQuestions(res.questions);
    } finally {
      setActionLoading(null);
    }
  };

  const handleInterview = async () => {
    if (transcript.length < 10) return;
    setActionLoading("interview");
    try {
      await api.conductInterview(candidateId, transcript);
      setTranscript("");
      await load();
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatusChange = async (status: string) => {
    await api.updateCandidateStatus(candidateId, status);
    await load();
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (!candidate) return null;

  const latestInterview = interviews[0];

  return (
    <div className="space-y-8">
      <header>
        <Link
          to={`/jobs/${candidate.job_id}`}
          className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {candidate.job_title || "Job"}
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-white">{candidate.name}</h1>
            <p className="mt-1 text-slate-400">
              {candidate.email} · {candidate.experience_years} yrs exp
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className={`badge ${statusColor(candidate.status)}`}>
                {capitalize(candidate.status)}
              </span>
              <select
                value={candidate.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-sm text-slate-300"
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>{capitalize(s)}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <ScoreRing score={candidate.screening_score} size={64} />
              <p className="mt-1 text-xs text-slate-500">Screening</p>
            </div>
            <div className="text-center">
              <ScoreRing score={candidate.ranking_score} size={64} />
              <p className="mt-1 text-xs text-slate-500">Ranking</p>
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-white">
            <Sparkles className="h-4 w-4 text-brand-400" />
            AI Summary
          </h2>
          {candidate.ai_summary ? (
            <p className="text-sm leading-relaxed text-slate-300">{candidate.ai_summary}</p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-500">Not screened yet</p>
              <button onClick={handleScreen} disabled={!!actionLoading} className="btn-primary">
                <Brain className="h-4 w-4" />
                {actionLoading === "screen" ? "Screening..." : "Run AI Screening"}
              </button>
            </div>
          )}
          {candidate.screening_notes && (
            <p className="mt-4 text-sm text-slate-500">{candidate.screening_notes}</p>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-3 font-semibold text-white">Skills & Analysis</h2>
          <p className="text-sm text-slate-400">
            <span className="text-slate-300">Skills:</span> {candidate.skills || "—"}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-emerald-500/10 p-3">
              <p className="text-xs font-medium text-emerald-400">Strengths</p>
              <p className="mt-1 text-sm text-slate-300">{candidate.strengths || "—"}</p>
            </div>
            <div className="rounded-xl bg-red-500/10 p-3">
              <p className="text-xs font-medium text-red-400">Weaknesses</p>
              <p className="mt-1 text-sm text-slate-300">{candidate.weaknesses || "—"}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
          <MessageSquare className="h-5 w-5 text-brand-400" />
          AI Interview
        </h2>

        <div className="space-y-4">
          <button onClick={handleLoadQuestions} disabled={!!actionLoading} className="btn-secondary">
            {actionLoading === "questions" ? "Generating..." : "Generate Interview Questions"}
          </button>

          {questions && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                Questions
              </p>
              <pre className="whitespace-pre-wrap text-sm text-slate-300">{questions}</pre>
            </div>
          )}

          <textarea
            className="input min-h-[120px]"
            placeholder="Paste or type the interview transcript here..."
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
          />

          <button
            onClick={handleInterview}
            disabled={!!actionLoading || transcript.length < 10}
            className="btn-primary"
          >
            <Brain className="h-4 w-4" />
            {actionLoading === "interview" ? "Evaluating..." : "Evaluate Interview"}
          </button>
        </div>
      </div>

      {latestInterview && (
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
            <ThumbsUp className="h-5 w-5 text-emerald-400" />
            Latest Interview Result
          </h2>
          <div className="mb-4 flex flex-wrap gap-6">
            <div>
              <p className="text-xs text-slate-500">Technical</p>
              <p className={`text-2xl font-bold ${scoreColor(latestInterview.technical_score)}`}>
                {latestInterview.technical_score}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Communication</p>
              <p className={`text-2xl font-bold ${scoreColor(latestInterview.communication_score)}`}>
                {latestInterview.communication_score}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Overall</p>
              <p className={`text-2xl font-bold ${scoreColor(latestInterview.overall_score)}`}>
                {latestInterview.overall_score}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Recommendation</p>
              <p className="text-lg font-semibold text-brand-300">{latestInterview.recommendation}</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-slate-300">{latestInterview.ai_feedback}</p>
        </div>
      )}
    </div>
  );
}
