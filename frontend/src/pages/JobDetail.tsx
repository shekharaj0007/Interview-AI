import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Brain,
  ListOrdered,
  Upload,
  UserPlus,
} from "lucide-react";
import { api } from "../api";
import { ScoreRing } from "../components/StatCard";
import type { Candidate, Job } from "../types";
import { capitalize, statusColor } from "../utils";

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const jobId = Number(id);
  const fileRef = useRef<HTMLInputElement>(null);

  const [job, setJob] = useState<Job | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = async () => {
    const [j, c] = await Promise.all([
      api.getJob(jobId),
      api.getCandidates(jobId),
    ]);
    setJob(j);
    setCandidates(c);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [jobId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionLoading("upload");
    try {
      await api.uploadResume(jobId, file);
      await load();
    } finally {
      setActionLoading(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleScreen = async (candidateId: number) => {
    setActionLoading(`screen-${candidateId}`);
    try {
      await api.screenCandidate(candidateId);
      await load();
    } finally {
      setActionLoading(null);
    }
  };

  const handleRank = async () => {
    setActionLoading("rank");
    try {
      await api.rankCandidates(jobId);
      await load();
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="space-y-8">
      <header>
        <Link to="/jobs" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to Jobs
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">{job.title}</h1>
            <p className="mt-1 text-slate-400">{job.department} · {candidates.length} candidates</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleRank}
              disabled={!!actionLoading || candidates.length === 0}
              className="btn-secondary"
            >
              <ListOrdered className="h-4 w-4" />
              {actionLoading === "rank" ? "Ranking..." : "AI Rank All"}
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={!!actionLoading}
              className="btn-primary"
            >
              <Upload className="h-4 w-4" />
              {actionLoading === "upload" ? "Uploading..." : "Upload Resume"}
            </button>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleUpload} />
          </div>
        </div>
      </header>

      <div className="card p-6">
        <h2 className="mb-2 font-semibold text-white">Requirements</h2>
        <pre className="whitespace-pre-wrap text-sm text-slate-400">{job.requirements}</pre>
      </div>

      <div>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
          <UserPlus className="h-5 w-5 text-brand-400" />
          Candidates (ranked)
        </h2>

        {candidates.length === 0 ? (
          <div className="card py-12 text-center text-slate-500">
            Upload resumes to start AI screening
          </div>
        ) : (
          <div className="space-y-3">
            {candidates.map((c, i) => (
              <div key={c.id} className="card flex flex-wrap items-center gap-4 p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600/20 text-sm font-bold text-brand-300">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <Link to={`/candidates/${c.id}`} className="font-semibold text-white hover:text-brand-300">
                    {c.name}
                  </Link>
                  <p className="text-sm text-slate-400">{c.email}</p>
                  {c.ai_summary && (
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{c.ai_summary}</p>
                  )}
                </div>
                <ScoreRing score={c.ranking_score || c.screening_score} />
                <span className={`badge ${statusColor(c.status)}`}>{capitalize(c.status)}</span>
                {!c.ai_summary && (
                  <button
                    onClick={() => handleScreen(c.id)}
                    disabled={!!actionLoading}
                    className="btn-secondary text-xs"
                  >
                    <Brain className="h-3.5 w-3.5" />
                    {actionLoading === `screen-${c.id}` ? "Screening..." : "AI Screen"}
                  </button>
                )}
                <Link to={`/candidates/${c.id}`} className="btn-primary text-xs">
                  View Profile
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
