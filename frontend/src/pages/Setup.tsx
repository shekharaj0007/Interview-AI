import { FormEvent, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { mockApi } from "../api/mockInterview";
import StudentLayout from "../components/StudentLayout";

export default function Setup() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    student_name: "",
    target_role: "",
    interview_type: (params.get("type") as "technical" | "hr" | "behavioral") || "technical",
    experience_level: "fresher" as "fresher" | "junior" | "mid",
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const session = await mockApi.start(form);
      navigate(`/interview/${session.id}`, { state: { session } });
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <StudentLayout>
      <div className="mx-auto max-w-lg">
        <h1 className="text-3xl font-bold">Set up your mock interview</h1>
        <p className="mt-2 text-slate-400">AI will ask 5 questions based on your profile</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Your name</label>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-slate-600 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              placeholder="e.g. Rahul Kumar"
              value={form.student_name}
              onChange={(e) => setForm({ ...form, student_name: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Target role</label>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-slate-600 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              placeholder="e.g. Software Engineer, Data Analyst"
              value={form.target_role}
              onChange={(e) => setForm({ ...form, target_role: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Interview type</label>
            <select
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-violet-500 focus:outline-none"
              value={form.interview_type}
              onChange={(e) => setForm({ ...form, interview_type: e.target.value as typeof form.interview_type })}
            >
              <option value="technical">Technical Interview</option>
              <option value="hr">HR Interview</option>
              <option value="behavioral">Behavioral Interview</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Experience level</label>
            <select
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-violet-500 focus:outline-none"
              value={form.experience_level}
              onChange={(e) => setForm({ ...form, experience_level: e.target.value as typeof form.experience_level })}
            >
              <option value="fresher">Fresher / Student</option>
              <option value="junior">Junior (1-2 years)</option>
              <option value="mid">Mid-level (3+ years)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-4 text-base font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {loading ? "Starting interview..." : "Begin Mock Interview"}
          </button>
        </form>
      </div>
    </StudentLayout>
  );
}
