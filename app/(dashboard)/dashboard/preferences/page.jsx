"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BiBot,
  BiCheckCircle,
  BiFilterAlt,
  BiHide,
  BiMoon,
  BiPlus,
  BiShow,
  BiSun,
  BiTrash,
} from "react-icons/bi";
import {
  ACCENT_PRESETS,
  applyAccent,
  applyTheme,
  getSavedAccent,
  getSavedTheme,
} from "@/app/utils/theme";
import { toast } from "sonner";
import { useAuth } from "@/app/contexts/AuthContext";
import Dropdown from "@/app/components/Dropdown";
import Modal from "@/app/components/Modal";
import ActionModal from "@/app/components/ActionModal";
import { AiApi } from "@/app/services/ApiClient";
import {
  useCategoriesQuery,
  useRuleMutations,
  useRulesQuery,
} from "@/app/hooks/useFinanceData";
import {
  CLAUDE_MODELS,
  DEFAULT_AI_SETTINGS,
  GEMINI_MODELS,
  getActiveAiRequestConfig,
  loadAiSettings,
  saveAiSettings,
} from "@/app/utils/aiSettings";

const CURRENCY_OPTIONS = [
  { key: "INR", name: "INR (₹)" },
  { key: "USD", name: "USD ($)" },
  { key: "EUR", name: "EUR (€)" },
  { key: "GBP", name: "GBP (£)" },
];

export default function Page() {
  const { user, provider, updateProfile } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [saving, setSaving] = useState(false);

  const [aiSettings, setAiSettings] = useState(DEFAULT_AI_SETTINGS);
  const [mounted, setMounted] = useState(false);
  const [envConfigured, setEnvConfigured] = useState({ gemini: false, claude: false });
  const [showApiKey, setShowApiKey] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [theme, setTheme] = useState("dark");
  const [accent, setAccent] = useState("silver");
  const [backingUp, setBackingUp] = useState(false);

  useEffect(() => {
    setTheme(getSavedTheme());
    setAccent(getSavedAccent());
  }, []);

  // Custom Merchant Rules
  const { data: rules = [] } = useRulesQuery();
  const { createRule, deleteRule } = useRuleMutations();
  const { data: categories = [] } = useCategoriesQuery();
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [deleteRuleTarget, setDeleteRuleTarget] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    pattern: "",
    match_type: "contains",
    payee: "",
    category: "",
    tags: "",
    priority: "10",
  });

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ key: c.name, name: c.name })),
    [categories]
  );

  const openAddRuleModal = () => {
    setRuleForm({
      pattern: "",
      match_type: "contains",
      payee: "",
      category: categories[0]?.name || "Shopping",
      tags: "",
      priority: "10",
    });
    setRuleModalOpen(true);
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!ruleForm.pattern.trim()) {
      toast.error("Please enter a match pattern or keyword");
      return;
    }
    const tagsArr = ruleForm.tags
      ? ruleForm.tags.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean)
      : [];

    try {
      await createRule.mutateAsync({
        pattern: ruleForm.pattern.trim(),
        match_type: ruleForm.match_type,
        payee: ruleForm.payee.trim() || undefined,
        category: ruleForm.category || undefined,
        tags: tagsArr,
        priority: Number(ruleForm.priority) || 10,
      });
      toast.success(`Rule for "${ruleForm.pattern.trim()}" added`);
      setRuleModalOpen(false);
    } catch (err) {
      toast.error(err.message || "Failed to save rule");
    }
  };

  const confirmDeleteRule = async () => {
    if (!deleteRuleTarget) return;
    try {
      await deleteRule.mutateAsync(deleteRuleTarget.id);
      toast.success("Rule deleted");
    } catch (err) {
      toast.error(err.message || "Failed to delete rule");
    } finally {
      setDeleteRuleTarget(null);
    }
  };

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
      setCurrency(user.currency || "INR");
    }
  }, [user]);

  useEffect(() => {
    setMounted(true);
    setAiSettings(loadAiSettings());
    AiApi.getStatus()
      .then((res) => {
        if (res?.envConfigured) setEnvConfigured(res.envConfigured);
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ firstName, lastName, currency });
      toast.success("Preferences updated");
    } catch (err) {
      toast.error(err.message || "Failed to update preferences");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAi = (e) => {
    e.preventDefault();
    const saved = saveAiSettings(aiSettings);
    setAiSettings(saved);
    toast.success("AI settings saved to this browser");
  };

  const handleTestAi = async () => {
    saveAiSettings(aiSettings);
    const active = getActiveAiRequestConfig(aiSettings);
    setTestingAi(true);
    try {
      const res = await AiApi.testConnection(active);
      toast.success(
        `Connected to ${res.provider === "claude" ? "Claude" : "Gemini"} (${res.model})`
      );
    } catch (err) {
      toast.error(err.message || "AI connection test failed");
    } finally {
      setTestingAi(false);
    }
  };

  const activeProvider = aiSettings.provider === "claude" ? "claude" : "gemini";
  const providerMeta =
    activeProvider === "claude"
      ? {
          keyLabel: "Claude API Key",
          modelLabel: "Claude Model",
          keyField: "claudeKey",
          modelField: "claudeModel",
          placeholder: "sk-ant-...",
          models: CLAUDE_MODELS,
          hasEnvFallback: envConfigured.claude,
        }
      : {
          keyLabel: "Gemini API Key",
          modelLabel: "Gemini Model",
          keyField: "geminiKey",
          modelField: "geminiModel",
          placeholder: "AIza...",
          models: GEMINI_MODELS,
          hasEnvFallback: envConfigured.gemini,
        };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-8">
      <div className="lg:col-span-7 flex flex-col gap-5">
        <form
          onSubmit={handleSave}
          className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-6 flex flex-col gap-5"
        >
          <div>
            <h2 className="text-lg font-normal text-ink-secondary">
              Profile &amp; Display Preferences
            </h2>
            <p className="text-xs text-ink-subtle mt-0.5">
              Manage your account details and preferred currency display.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">First Name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="bg-surface border border-line-subtle rounded-xl px-4 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-line-focus"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="bg-surface border border-line-subtle rounded-xl px-4 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-line-focus"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Email</label>
              <input
                type="email"
                value={user?.email || ""}
                disabled
                className="bg-surface border border-line-faint rounded-xl px-4 py-2.5 text-sm text-ink-subtle cursor-not-allowed"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Currency</label>
              <Dropdown
                options={CURRENCY_OPTIONS}
                value={currency}
                onChange={(opt) => setCurrency(opt.key)}
                triggerClass="w-full flex items-center justify-between gap-2 bg-surface border border-line-subtle hover:bg-surface-hover rounded-xl px-4 py-2.5 text-sm text-ink-primary cursor-pointer transition-colors"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-cta hover:bg-cta-hover text-cta-ink rounded-full text-sm font-medium cursor-pointer transition-colors disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </form>

        {/* AI Provider & API Keys (BYOK) */}
        <form
          onSubmit={handleSaveAi}
          className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-6 flex flex-col gap-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BiBot size={19} className="text-ink-secondary" />
                <h2 className="text-lg font-normal text-ink-secondary">
                  AI Provider &amp; API Keys
                </h2>
              </div>
              <p className="text-xs text-ink-subtle mt-1">
                Used to parse bank statements and generate spending analysis. Keys are kept in your browser or loaded from server{" "}
                <code className="px-1 py-0.5 bg-surface rounded text-[11px]">.env.local</code>.
              </p>
            </div>
          </div>

          {/* Active Provider Toggle */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Active AI Provider</label>
            <div className="flex bg-surface border border-line-subtle p-1 rounded-full self-start">
              {[
                { key: "gemini", label: "Google Gemini" },
                { key: "claude", label: "Anthropic Claude" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() =>
                    setAiSettings((prev) => ({ ...prev, provider: opt.key }))
                  }
                  className={`px-4 py-1.5 rounded-full text-xs cursor-pointer transition-colors ${
                    activeProvider === opt.key
                      ? "bg-cta text-cta-ink font-medium"
                      : "text-ink-subtle hover:text-ink-primary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Active Provider Key & Model */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs text-ink-subtle">
                  {providerMeta.keyLabel}
                </label>
                {providerMeta.hasEnvFallback && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-green-100">
                    <BiCheckCircle size={12} />
                    .env.local fallback
                  </span>
                )}
              </div>
              <div className="flex items-center bg-surface border border-line-subtle rounded-xl px-3.5 py-2.5 gap-2 focus-within:border-line-focus">
                <input
                  type={showApiKey ? "text" : "password"}
                  placeholder={
                    providerMeta.hasEnvFallback
                      ? "Using .env.local (or paste override)"
                      : providerMeta.placeholder
                  }
                  value={aiSettings[providerMeta.keyField] || ""}
                  onChange={(e) =>
                    setAiSettings((prev) => ({
                      ...prev,
                      [providerMeta.keyField]: e.target.value,
                    }))
                  }
                  className="bg-transparent text-sm text-ink-primary placeholder:text-ink-placeholder focus:outline-none w-full"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((v) => !v)}
                  className="text-ink-subtle hover:text-ink-primary cursor-pointer"
                  aria-label={`Toggle ${providerMeta.keyLabel} visibility`}
                >
                  {showApiKey ? <BiHide size={16} /> : <BiShow size={16} />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">
                {providerMeta.modelLabel}
              </label>
              <Dropdown
                options={providerMeta.models}
                value={aiSettings[providerMeta.modelField]}
                onChange={(opt) =>
                  setAiSettings((prev) => ({
                    ...prev,
                    [providerMeta.modelField]: opt.key,
                  }))
                }
                triggerClass="w-full flex items-center justify-between gap-2 bg-surface border border-line-subtle hover:bg-surface-hover rounded-xl px-4 py-2.5 text-sm text-ink-primary cursor-pointer transition-colors"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 bg-cta hover:bg-cta-hover text-cta-ink rounded-full text-sm font-medium cursor-pointer transition-colors"
            >
              Save AI Settings
            </button>
            <button
              type="button"
              onClick={handleTestAi}
              disabled={testingAi}
              className="px-5 py-2.5 bg-surface hover:bg-surface-hover border border-line-subtle text-ink-secondary rounded-full text-sm cursor-pointer transition-colors disabled:opacity-60"
            >
              {testingAi ? "Testing..." : "Test Connection"}
            </button>
          </div>
        </form>

        {/* Merchant Categorization Rules Manager */}
        <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BiFilterAlt size={19} className="text-ink-secondary" />
                <h2 className="text-lg font-normal text-ink-secondary">
                  Merchant Categorization Rules
                </h2>
              </div>
              <p className="text-xs text-ink-subtle mt-0.5">
                Automatically assign payee names, categories, and tags to transactions matching specific keywords.
              </p>
            </div>

            <button
              type="button"
              onClick={openAddRuleModal}
              className="px-4 py-2 bg-cta hover:bg-cta-hover text-cta-ink rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all active:scale-[0.97]"
            >
              <BiPlus size={16} />
              Add Rule
            </button>
          </div>

          {rules.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-subtle bg-surface/50 rounded-xl border border-line-subtle p-4">
              No custom rules yet. FinTrack automatically uses built-in merchant rules (e.g., Zomato, Swiggy, Amazon, IRCTC). Click &ldquo;Add Rule&rdquo; to add your own personal patterns.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className="bg-surface rounded-xl border border-line-subtle p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-mono px-2 py-0.5 rounded bg-tint text-ink-primary">
                      {rule.pattern}
                    </span>
                    <span className="text-ink-subtle text-[11px]">({rule.match_type})</span>
                    <span className="text-ink-subtle">→</span>
                    {rule.payee && (
                      <span className="font-medium text-ink-primary">{rule.payee}</span>
                    )}
                    {rule.category && (
                      <span className="px-2 py-0.5 bg-tint-subtle text-ink-secondary rounded-full">
                        {rule.category}
                      </span>
                    )}
                    {Array.isArray(rule.tags) && rule.tags.length > 0 && (
                      <div className="flex items-center gap-1">
                        {rule.tags.map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 bg-tint-hover text-[10px] text-ink-muted rounded-full"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteRuleTarget(rule)}
                    className="p-1.5 text-ink-subtle hover:text-red-100 hover:bg-tint rounded-full transition-colors cursor-pointer shrink-0"
                    title="Delete rule"
                  >
                    <BiTrash size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-normal text-ink-secondary">
              Appearance
            </h3>
            <p className="text-xs text-ink-subtle mt-1">
              Switch between Dark Mode and Light Mode.
            </p>
          </div>
          <div className="flex items-center bg-surface border border-line-subtle p-1 rounded-full">
            <button
              type="button"
              onClick={() => {
                const next = applyTheme("dark");
                setTheme(next);
                toast.success("Switched to Dark Mode");
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs cursor-pointer transition-colors ${
                theme === "dark"
                  ? "bg-cta text-cta-ink font-medium"
                  : "text-ink-subtle hover:text-ink-primary"
              }`}
            >
              <BiMoon size={14} />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = applyTheme("light");
                setTheme(next);
                toast.success("Switched to Light Mode");
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs cursor-pointer transition-colors ${
                theme === "light"
                  ? "bg-cta text-cta-ink font-medium"
                  : "text-ink-subtle hover:text-ink-primary"
              }`}
            >
              <BiSun size={14} />
              <span>Light</span>
            </button>
          </div>

          <div className="w-full pt-3 border-t border-line-faint flex items-center justify-between gap-3">
            <span className="text-xs text-ink-subtle">Accent Color</span>
            <div className="flex items-center gap-2">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  title={preset.label}
                  onClick={() => {
                    const next = applyAccent(preset.key);
                    setAccent(next);
                    toast.success(`Accent set to ${preset.label}`);
                  }}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    accent === preset.key ? "ring-2 ring-ink-primary scale-110" : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: preset.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-6 flex flex-col gap-3">
          <h3 className="text-base font-normal text-ink-secondary">
            Full Workspace Backup &amp; Restore
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            Download a complete JSON snapshot of your wallets, categories, rules, goals, recurring bills, and transactions—or restore transactions from a backup file.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={backingUp}
              onClick={async () => {
                setBackingUp(true);
                try {
                  const res = await fetch("/api/backup", { credentials: "include" });
                  if (!res.ok) throw new Error("Backup failed");
                  const data = await res.json();
                  const blob = new Blob([JSON.stringify(data, null, 2)], {
                    type: "application/json",
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `fintrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                  toast.success("Downloaded full workspace backup");
                } catch (err) {
                  toast.error(err.message || "Backup failed");
                } finally {
                  setBackingUp(false);
                }
              }}
              className="px-4 py-2 bg-surface hover:bg-surface-hover border border-line-subtle text-ink-secondary rounded-full text-xs cursor-pointer transition-colors disabled:opacity-50"
            >
              {backingUp ? "Exporting..." : "Export Full Backup (.json)"}
            </button>
            <label className="px-4 py-2 bg-surface hover:bg-surface-hover border border-line-subtle text-ink-secondary rounded-full text-xs cursor-pointer transition-colors">
              <span>Restore Backup (.json)</span>
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const parsed = JSON.parse(text);
                    const res = await fetch("/api/backup", {
                      method: "POST",
                      credentials: "include",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(parsed),
                    });
                    const out = await res.json();
                    if (!res.ok) throw new Error(out.error || "Restore failed");
                    toast.success(`Restored ${out.restoredTransactions || 0} transactions`);
                  } catch (err) {
                    toast.error(err.message || "Invalid backup file");
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-6 flex flex-col gap-2">
          <h3 className="text-base font-normal text-ink-secondary">
            Active Storage Provider
          </h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            Currently connected via{" "}
            <span className="font-medium text-ink-primary">
              {provider === "mysql" ? "MySQL" : "Supabase"}
            </span>
            . You can switch between MySQL and Supabase anytime using{" "}
            <code className="px-1.5 py-0.5 bg-surface rounded text-xs text-ink-secondary">
              DB_PROVIDER
            </code>{" "}
            in your environment file.
          </p>
        </div>

        <div className="bg-surface-elevated/50 rounded-2xl border border-line-subtle p-6 flex flex-col gap-3">
          <h3 className="text-base font-normal text-ink-secondary">
            Bank Statements &amp; Google Pay Import
          </h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            Upload PDF, CSV, or Excel bank statements for AI parsing and automatic categorization, or import Google Pay history.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/import"
              className="px-4 py-2 bg-surface hover:bg-surface-hover border border-line-subtle text-ink-secondary rounded-full text-sm transition-colors"
            >
              Open Data Importer
            </Link>
            <Link
              href="/dashboard/insights"
              className="px-4 py-2 bg-surface hover:bg-surface-hover border border-line-subtle text-ink-secondary rounded-full text-sm transition-colors"
            >
              Open AI Insights
            </Link>
          </div>
        </div>
      </div>

      {/* Add Rule Modal */}
      <Modal
        isOpen={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title="Add Categorization Rule"
        subtitle="Match future transaction descriptions to auto-assign metadata."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveRule} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">
              Match Pattern (Text or Regex)
            </label>
            <input
              type="text"
              placeholder="e.g. UBER|OLA or STARBUCKS"
              value={ruleForm.pattern}
              onChange={(e) =>
                setRuleForm((prev) => ({ ...prev, pattern: e.target.value }))
              }
              autoFocus
              className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary font-mono focus:outline-none focus:border-line-focus"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Match Type</label>
              <select
                value={ruleForm.match_type}
                onChange={(e) =>
                  setRuleForm((prev) => ({ ...prev, match_type: e.target.value }))
                }
                className="bg-surface-elevated border border-line rounded-xl px-3 py-2.5 text-sm text-ink-primary focus:outline-none"
              >
                <option value="contains">Contains Text</option>
                <option value="regex">Regular Expression</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Target Payee</label>
              <input
                type="text"
                placeholder="e.g. Uber"
                value={ruleForm.payee}
                onChange={(e) =>
                  setRuleForm((prev) => ({ ...prev, payee: e.target.value }))
                }
                className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-line-focus"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Target Category</label>
            <Dropdown
              options={categoryOptions}
              value={ruleForm.category}
              onChange={(opt) =>
                setRuleForm((prev) => ({ ...prev, category: opt.key }))
              }
              triggerClass="w-full flex items-center justify-between gap-2 bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Tags (Comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. travel, work, taxi"
              value={ruleForm.tags}
              onChange={(e) =>
                setRuleForm((prev) => ({ ...prev, tags: e.target.value }))
              }
              className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-line-focus"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRuleModalOpen(false)}
              className="px-4 py-2 rounded-full text-sm bg-surface-elevated text-ink-body hover:bg-surface-hover cursor-pointer transition-all active:scale-[0.97]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createRule.isPending}
              className="px-5 py-2 rounded-full text-sm font-medium bg-cta text-cta-ink hover:bg-cta-hover cursor-pointer transition-all active:scale-[0.97] disabled:opacity-60"
            >
              {createRule.isPending ? "Adding..." : "Add Rule"}
            </button>
          </div>
        </form>
      </Modal>

      <ActionModal
        isOpen={Boolean(deleteRuleTarget)}
        content={`Delete rule "${deleteRuleTarget?.pattern}"? Future transactions will not match this rule.`}
        primaryBtnText="Delete"
        secBtnText="Cancel"
        primaryAction={confirmDeleteRule}
        secAction={() => setDeleteRuleTarget(null)}
      />
    </div>
  );
}
