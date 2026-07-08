import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Loader2, Mic, MicOff, Send, Volume2 } from "lucide-react";
import { mockApi } from "../api/mockInterview";
import StudentLayout, { AIAvatar } from "../components/StudentLayout";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import type { MockSession } from "../mock-types";

interface ChatMessage {
  role: "ai" | "student" | "feedback";
  text: string;
  score?: number;
}

export default function InterviewRoom() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const sessionId = Number(id);

  const [session, setSession] = useState<MockSession | null>(
    (location.state as { session?: MockSession })?.session || null
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const { listening, transcript, supported, start, stop, setTranscript } = useSpeechRecognition();

  useEffect(() => {
    if (!session) {
      mockApi.getSession(sessionId).then(setSession).catch(() => navigate("/setup"));
    }
  }, [sessionId, session, navigate]);

  useEffect(() => {
    if (session && messages.length === 0) {
      const initial: ChatMessage[] = [];
      if (session.opening_message) {
        initial.push({ role: "ai", text: session.opening_message });
      }
      if (session.current_question) {
        initial.push({ role: "ai", text: session.current_question });
      }
      setMessages(initial);
      speakText(session.current_question || session.opening_message);
    }
  }, [session]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (transcript) setAnswer(transcript);
  }, [transcript]);

  const speakText = (text: string) => {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    utter.pitch = 1;
    setAiSpeaking(true);
    utter.onend = () => setAiSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const handleMic = () => {
    if (listening) {
      stop();
    } else {
      setAnswer("");
      setTranscript("");
      start();
    }
  };

  const handleSubmit = async () => {
    const text = answer.trim();
    if (text.length < 3 || submitting) return;

    setSubmitting(true);
    stop();
    setMessages((m) => [...m, { role: "student", text }]);
    setAnswer("");

    try {
      const result = await mockApi.submitAnswer(sessionId, text);
      setSession(result.session);

      setMessages((m) => [
        ...m,
        { role: "feedback", text: result.feedback, score: result.answer_score },
      ]);

      if (result.is_complete) {
        setTimeout(() => navigate(`/results/${sessionId}`, { state: { session: result.session } }), 1500);
      } else if (result.next_question) {
        setTimeout(() => {
          setMessages((m) => [...m, { role: "ai", text: result.next_question }]);
          speakText(result.next_question);
        }, 800);
      }
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!session) {
    return (
      <StudentLayout>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
        </div>
      </StudentLayout>
    );
  }

  const progress = ((session.question_number - 1) / session.total_questions) * 100;

  return (
    <StudentLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{session.target_role}</h1>
          <p className="text-sm capitalize text-slate-500">
            {session.interview_type} interview · Question {session.question_number} of {session.total_questions}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-400">{session.student_name}</p>
        </div>
      </div>

      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-500"
          style={{ width: `${progress + 20}%` }}
        />
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02]">
        <div className="flex items-center gap-4 border-b border-white/[0.06] p-5">
          <AIAvatar speaking={aiSpeaking} />
          <div>
            <p className="font-semibold text-violet-300">AI Interviewer</p>
            <p className="flex items-center gap-1 text-xs text-slate-500">
              {aiSpeaking ? (
                <>
                  <Volume2 className="h-3 w-3 animate-pulse" /> Speaking...
                </>
              ) : (
                "Listening for your answer"
              )}
            </p>
          </div>
        </div>

        <div className="max-h-[420px] space-y-4 overflow-y-auto p-5">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "student" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "ai"
                    ? "rounded-tl-sm bg-violet-600/15 text-violet-100 ring-1 ring-violet-500/20"
                    : msg.role === "student"
                    ? "rounded-tr-sm bg-white/10 text-white"
                    : "rounded-tl-sm bg-emerald-500/10 text-emerald-200 ring-1 ring-emerald-500/20"
                }`}
              >
                {msg.role === "feedback" && (
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    AI Feedback {msg.score !== undefined ? `· ${Math.round(msg.score)}%` : ""}
                  </p>
                )}
                {msg.text}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        <div className="border-t border-white/[0.06] p-5">
          <textarea
            className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            rows={3}
            placeholder={supported ? "Type your answer or click the mic to speak..." : "Type your answer here..."}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={submitting || session.status === "completed"}
          />

          <div className="mt-3 flex items-center gap-3">
            {supported && (
              <button
                type="button"
                onClick={handleMic}
                disabled={submitting}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  listening
                    ? "bg-red-500/20 text-red-300 ring-2 ring-red-500/40"
                    : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {listening ? "Stop Recording" : "Speak Answer"}
              </button>
            )}
            <button
              onClick={handleSubmit}
              disabled={submitting || answer.trim().length < 3}
              className="ml-auto flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-40"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? "Evaluating..." : "Submit Answer"}
            </button>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
