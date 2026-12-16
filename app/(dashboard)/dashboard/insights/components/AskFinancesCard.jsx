"use client";

import { useState } from "react";
import { BiBot, BiCheckCircle, BiPlus, BiSend } from "react-icons/bi";
import { toast } from "sonner";
import { AiApi } from "@/app/services/ApiClient";
import { cFormat } from "@/app/utils/currencyFormat";

const QUICK_PROMPTS = [
  "Why did I spend more this month?",
  "What are my top merchants?",
  "How much free cash do I have?",
  "What are my weekend expenses?",
];

export default function AskFinancesCard({
  period,
  activeAi,
  detectedSubscriptions = [],
  existingRecurring = [],
  onTrackRecurring,
  currency = "INR",
}) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [qaHistory, setQaHistory] = useState([]);
  const [trackedPayees, setTrackedPayees] = useState(new Set());

  const handleAsk = async (qText) => {
    const clean = String(qText ?? question).trim();
    if (!clean) return;
    setAsking(true);
    try {
      const res = await AiApi.askQuestion({
        question: clean,
        period,
        provider: activeAi.provider,
        apiKey: activeAi.apiKey,
        model: activeAi.model,
      });
      setQaHistory((prev) => [
        { q: clean, a: res.answer, mode: res.mode },
        ...prev.slice(0, 4),
      ]);
      if (!qText) setQuestion("");
    } catch (err) {
      toast.error(err.message || "Failed to answer question");
    } finally {
      setAsking(false);
    }
  };

  const existingTitlesLower = new Set(
    (existingRecurring || []).map((r) => String(r.title || "").toLowerCase())
  );
  const untrackedSubs = (detectedSubscriptions || []).filter(
    (s) =>
      !existingTitlesLower.has(s.payee.toLowerCase()) &&
      !trackedPayees.has(s.payee.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Interactive Ask Your Finances Q&A */}
      <div className="lg:col-span-7 bg-surface-elevated/45 border border-line-subtle rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-normal text-ink-secondary">
              Ask Your Finances
            </h3>
            <p className="text-xs text-ink-subtle mt-0.5">
              Ask direct questions grounded in your actual transactions, categories, and balances.
            </p>
          </div>
          <BiBot size={18} className="text-ink-subtle shrink-0" />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={asking}
              onClick={() => handleAsk(prompt)}
              className="px-3 py-1 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-body cursor-pointer transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. How much did I spend on Food & Dining?"
            className="flex-1 bg-surface border border-line-subtle rounded-full px-4 py-2 text-sm text-ink-primary placeholder:text-ink-placeholder focus:outline-none focus:border-line-focus"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="px-4 py-2 rounded-full bg-cta hover:bg-cta-hover text-cta-ink text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <BiSend size={14} />
            <span>{asking ? "Thinking..." : "Ask"}</span>
          </button>
        </form>

        {qaHistory.length > 0 && (
          <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto pr-1">
            {qaHistory.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-surface border border-line-faint p-3.5 flex flex-col gap-1.5"
              >
                <div className="text-xs font-medium text-ink-secondary">
                  {item.q}
                </div>
                <div className="text-xs sm:text-sm text-ink-body leading-relaxed">
                  {item.a}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Auto-Detected Repeating Charges / Subscriptions */}
      <div className="lg:col-span-5 bg-surface-elevated/45 border border-line-subtle rounded-2xl p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-normal text-ink-secondary">
              Detected Repeating Charges
            </h3>
            <p className="text-xs text-ink-subtle mt-0.5">
              Auto-discovered from your last 6 months of transactions.
            </p>
          </div>
        </div>

        {untrackedSubs.length === 0 ? (
          <div className="py-6 text-center text-xs text-ink-subtle flex flex-col items-center gap-1.5">
            <BiCheckCircle size={20} className="text-green-100" />
            <span>No untracked repeating charges detected.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {untrackedSubs.map((sub) => (
              <div
                key={sub.payee}
                className="rounded-xl bg-surface border border-line-faint p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink-primary truncate">
                    {sub.payee}
                  </div>
                  <div className="text-xs text-ink-subtle mt-0.5 tabular-nums">
                    ~{cFormat(sub.avgAmount, { currency })}/{sub.estimatedFrequency} ·{" "}
                    {cFormat(sub.annualCost, { currency, decimals: 0 })}/yr ({sub.count} charges)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await onTrackRecurring(sub);
                      setTrackedPayees((prev) => new Set([...prev, sub.payee.toLowerCase()]));
                    } catch {
                      // handled by caller
                    }
                  }}
                  className="px-3 py-1.5 rounded-full bg-tint hover:bg-tint-active text-xs font-medium text-ink-primary inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  <BiPlus size={14} />
                  Track
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
