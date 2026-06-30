"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion, AnimatePresence } from "framer-motion";

const STEPS = [
  { name: "search", label: "Searching", detail: "Finding recent, reliable sources" },
  { name: "reader", label: "Reading", detail: "Scraping the most relevant source" },
  { name: "writer", label: "Drafting", detail: "Writing the report" },
  { name: "critic", label: "Reviewing", detail: "Critiquing the draft" },
];

const SUGGESTIONS = [
  "AI in healthcare",
  "Climate policy",
  "Quantum computing",
  "Renewable energy storage",
];

export default function Home() {
  const [topic, setTopic] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [stepStatus, setStepStatus] = useState({});
  const [report, setReport] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  async function runPipeline(e, overrideTopic) {
    if (e) e.preventDefault();
    const finalTopic = overrideTopic ?? topic;
    if (!finalTopic.trim() || isRunning) return;

    setTopic(finalTopic);
    setHasStarted(true);
    setIsRunning(true);
    setStepStatus({});
    setReport(null);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/research/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: finalTopic }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Could not reach the research backend.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop();

        for (const raw of events) {
          if (!raw.trim()) continue;
          const lines = raw.split("\n");
          const eventLine = lines.find((l) => l.startsWith("event:"));
          const dataLine = lines.find((l) => l.startsWith("data:"));
          if (!eventLine || !dataLine) continue;

          const eventType = eventLine.replace("event:", "").trim();
          const data = JSON.parse(dataLine.replace("data:", "").trim());

          if (eventType === "step") {
            setStepStatus((prev) => ({ ...prev, [data.name]: data.status }));
          } else if (eventType === "complete") {
            setReport(data.report);
            setFeedback(data.feedback);
          } else if (eventType === "error") {
            setError(data.message);
          }
        }
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsRunning(false);
    }
  }

  function startNewSearch() {
    setHasStarted(false);
    setTopic("");
    setStepStatus({});
    setReport(null);
    setFeedback(null);
    setError(null);
  }

  const completedCount = Object.values(stepStatus).filter((s) => s === "done").length;

  return (
    <main className="min-h-screen flex flex-col items-center px-6 py-12">
      <AnimatePresence mode="wait">
        {!hasStarted ? (
          // ---------- GREETING / HERO STATE ----------
          <motion.div
            key="hero"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col items-center justify-center flex-1 w-full max-w-2xl text-center mt-[12vh]"
          >
            {/* Orb */}
            <div className="float-orb w-20 h-20 rounded-2xl bg-white/70 backdrop-blur-sm shadow-[0_8px_30px_rgba(124,110,240,0.25)] flex items-center justify-center mb-8">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet via-pink-300 to-sky-300" />
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold leading-tight text-ink">
              What should we research?
            </h1>
            <p className="text-ink-soft text-base mt-3 mb-10">
              Search, read, draft, and review — four agents, one report.
            </p>

            {/* Input */}
            <form
              onSubmit={runPipeline}
              className="w-full bg-white rounded-2xl shadow-[0_8px_30px_rgba(124,110,240,0.15)] p-2 flex items-center gap-2"
            >
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ask anything you need"
                className="flex-1 bg-transparent outline-none px-4 py-3 text-ink placeholder:text-ink-soft/60 text-[15px]"
              />
              <button
                type="submit"
                disabled={!topic.trim()}
                className="bg-violet hover:bg-violet-deep transition-colors text-white rounded-xl px-5 py-3 text-sm font-medium flex items-center gap-1.5 disabled:opacity-40"
              >
                Send
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>

            {/* Suggestion pills */}
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => runPipeline(null, s)}
                  className="bg-white/70 hover:bg-white text-ink-soft hover:text-ink text-sm px-4 py-2 rounded-full shadow-sm transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          // ---------- RESULTS STATE ----------
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full max-w-[640px]"
          >
            {/* Top bar */}
            <div className="flex items-center justify-between mb-10">
              <div>
                <p className="text-xs tracking-wide text-ink-soft uppercase mb-1">Researching</p>
                <h2 className="text-xl font-semibold text-ink">{topic}</h2>
              </div>
              <button
                onClick={startNewSearch}
                className="text-sm text-violet-deep hover:underline shrink-0"
              >
                New search
              </button>
            </div>

            {/* Timeline */}
            <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(124,110,240,0.12)] p-6 mb-10">
              <div className="relative pl-8">
                <div className="absolute left-[7px] top-2 bottom-2 w-px bg-rule" />
                <motion.div
                  className="absolute left-[7px] top-2 w-px bg-violet"
                  initial={{ height: 0 }}
                  animate={{ height: `${(completedCount / STEPS.length) * 100}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
                <div className="space-y-6">
                  {STEPS.map((step) => {
                    const status = stepStatus[step.name] || "pending";
                    return (
                      <div key={step.name} className="relative">
                        <div
                          className={`absolute -left-8 top-1 w-3.5 h-3.5 rounded-full border-2 transition-colors ${
                            status === "done"
                              ? "bg-sage border-sage"
                              : status === "running"
                              ? "bg-violet border-violet pulse-active"
                              : "bg-white border-rule"
                          }`}
                        />
                        <p
                          className={`text-sm font-medium transition-colors ${
                            status === "pending" ? "text-ink-soft/50" : "text-ink"
                          }`}
                        >
                          {step.label}
                          {status === "running" && (
                            <span className="text-violet-deep ml-2 text-xs font-normal">in progress</span>
                          )}
                          {status === "done" && (
                            <span className="text-sage ml-2 text-xs font-normal">done</span>
                          )}
                        </p>
                        <p className="text-ink-soft text-sm mt-0.5">{step.detail}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="mb-8 bg-white border-l-4 border-violet rounded-xl p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wide text-violet-deep mb-1 font-medium">
                  Pipeline stopped
                </p>
                <p className="text-ink-soft text-sm">{error}</p>
              </div>
            )}

            {/* Report */}
            <AnimatePresence>
              {report && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(124,110,240,0.12)] p-6 mb-8"
                >
                  <p className="text-xs tracking-wide text-violet-deep uppercase mb-4 font-medium">
                    Report
                  </p>
                  <article className="prose-dispatch text-[15px] leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {typeof report === "string" ? report : JSON.stringify(report)}
                    </ReactMarkdown>
                  </article>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Critic feedback */}
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.15 }}
                  className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(124,110,240,0.12)] p-6 mb-8"
                >
                  <p className="text-xs tracking-wide text-sage uppercase mb-4 font-medium">
                    Critic&apos;s notes
                  </p>
                  <article className="prose-dispatch text-[14px] text-ink-soft leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {typeof feedback === "string" ? feedback : JSON.stringify(feedback)}
                    </ReactMarkdown>
                  </article>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2 pointer-events-none">
        <div className="w-[min(92vw,560px)] rounded-full border border-white/70 bg-gradient-to-r from-violet/90 via-violet-deep/90 to-fuchsia-400/80 px-4 py-3 text-center shadow-[0_12px_35px_rgba(91,79,209,0.35)] backdrop-blur-md sm:px-5 sm:py-2.5">
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.24em] text-transparent bg-gradient-to-r from-white via-violet-50 to-white bg-clip-text drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)] sm:text-sm"
            style={{ fontFamily: '"Nunito Sans", "Segoe UI", sans-serif' }}
          >
            DEVELOPED BY SUFIYAN AHMAD
          </p>
        </div>
      </div>
    </main>
  );
}