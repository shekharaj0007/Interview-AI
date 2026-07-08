import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Plus, Trash2 } from "lucide-react";
import { api } from "../api";
import type { Job } from "../types";
import { capitalize, formatDate, statusColor } from "../utils";

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    department: "",
    description: "",
    requirements: "",
  });

  const load = () => api.getJobs().then(setJobs).finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createJob(form);
    setForm({ title: "", department: "", description: "", requirements: "" });
    setShowForm(false);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this job and all candidates?")) return;
    await api.deleteJob(id);
    load();
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Job Openings</h1>
          <p className="mt-1 text-slate-400">Create roles and manage candidate pipelines</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Job
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleCreate} className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold text-white">Create Job</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <input
              className="input"
              placeholder="Job title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </div>
          <textarea
            className="input min-h-[80px]"
            placeholder="Job description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <textarea
            className="input min-h-[100px]"
            placeholder="Requirements (one per line)"
            value={form.requirements}
            onChange={(e) => setForm({ ...form, requirements: e.target.value })}
            required
          />
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">Create Job</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-center">
          <Briefcase className="h-12 w-12 text-slate-600" />
          <p className="mt-4 text-slate-400">No jobs yet. Create your first opening.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map((job) => (
            <div key={job.id} className="card flex items-center justify-between p-5">
              <Link to={`/jobs/${job.id}`} className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-white hover:text-brand-300">
                    {job.title}
                  </h3>
                  <span className={`badge ${statusColor(job.status)}`}>
                    {capitalize(job.status)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-400">
                  {job.department || "General"} · {job.candidate_count} candidates ·{" "}
                  {formatDate(job.created_at)}
                </p>
              </Link>
              <button
                onClick={() => handleDelete(job.id)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
