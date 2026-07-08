import { Link } from "react-router-dom";
import { ArrowRight, Brain, MessageCircle, Mic, Target } from "lucide-react";
import StudentLayout from "../components/StudentLayout";

const types = [
  {
    id: "technical",
    title: "Technical Interview",
    desc: "Coding concepts, projects, system design basics",
    icon: Brain,
    color: "from-violet-500/20 to-violet-500/5 border-violet-500/20",
  },
  {
    id: "hr",
    title: "HR Interview",
    desc: "Tell me about yourself, strengths, career goals",
    icon: MessageCircle,
    color: "from-cyan-500/20 to-cyan-500/5 border-cyan-500/20",
  },
  {
    id: "behavioral",
    title: "Behavioral Interview",
    desc: "STAR method, teamwork, conflict, leadership",
    icon: Target,
    color: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/20",
  },
];

export default function Home() {
  return (
    <StudentLayout>
      <section className="py-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-violet-400">
          AI Mock Interview Platform
        </p>
        <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-bold leading-tight tracking-tight md:text-5xl">
          Practice interviews with AI.
          <span className="block text-violet-400">Get hired faster.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-lg text-slate-400">
          AI asks real interview questions. You reply by voice or text.
          Get instant feedback and a scorecard after every session.
        </p>
        <Link
          to="/setup"
          className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-violet-600/30 transition hover:bg-violet-500"
        >
          <Mic className="h-5 w-5" />
          Start Free Mock Interview
          <ArrowRight className="h-5 w-5" />
        </Link>
      </section>

      <section className="mt-16 grid gap-5 md:grid-cols-3">
        {types.map(({ id, title, desc, icon: Icon, color }) => (
          <Link
            key={id}
            to={`/setup?type=${id}`}
            className={`rounded-2xl border bg-gradient-to-br p-6 transition hover:scale-[1.02] ${color}`}
          >
            <Icon className="mb-4 h-8 w-8 text-violet-300" />
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <p className="mt-2 text-sm text-slate-400">{desc}</p>
          </Link>
        ))}
      </section>

      <section className="mt-16 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-8">
        <h2 className="text-center text-xl font-bold">How it works</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            { step: "1", title: "Choose your role", desc: "Pick interview type — Technical, HR, or Behavioral" },
            { step: "2", title: "AI asks questions", desc: "Speak your answer using the mic or type it out" },
            { step: "3", title: "Get your scorecard", desc: "Scores, feedback, and a personalized improvement plan" },
          ].map(({ step, title, desc }) => (
            <div key={step} className="text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-violet-600/20 text-sm font-bold text-violet-300">
                {step}
              </div>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </StudentLayout>
  );
}
