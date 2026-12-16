"use client";

import { useMemo, useState } from "react";
import { BiBoltCircle, BiEditAlt, BiRightArrowAlt } from "react-icons/bi";
import { toast } from "sonner";
import Modal from "@/app/components/Modal";
import { useAuth } from "@/app/contexts/AuthContext";
import {
  useCategoriesQuery,
  useTransactionMutations,
  useWalletsQuery,
} from "@/app/hooks/useFinanceData";
import { cFormat } from "@/app/utils/currencyFormat";
import { parseQuickAddInput } from "@/app/utils/quickAddParser";

const EXAMPLES = [
  "180 iced coffee",
  "1200/3 dinner split rahul",
  "+50000 salary",
  "450+120 groceries #home",
];

export default function QuickAddModal({
  isOpen,
  onClose,
  onOpenFullForm,
}) {
  const { user } = useAuth();
  const currency = user?.currency || "INR";
  const { data: wallets = [] } = useWalletsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { createTransaction } = useTransactionMutations();

  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);

  const defaultWallet = useMemo(() => {
    if (typeof window !== "undefined") {
      const last = window.localStorage.getItem("fintrack:lastWallet");
      if (last && wallets.some((w) => w.name === last)) return last;
    }
    return wallets[0]?.name || "Cash";
  }, [wallets]);

  const parsed = useMemo(
    () => parseQuickAddInput(input, { wallets, categories, defaultWallet }),
    [input, wallets, categories, defaultWallet]
  );

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!parsed) {
      toast.error("Enter an amount and description, e.g. '180 coffee'");
      return;
    }

    setSaving(true);
    try {
      await createTransaction.mutateAsync({
        type: parsed.type,
        amount: parsed.amount,
        created_at: new Date().toISOString(),
        transaction: {
          note: parsed.note,
          payee: parsed.payee || parsed.note,
          category: { key: parsed.category, name: parsed.category },
          wallet: { key: parsed.wallet, name: parsed.wallet },
          ...(parsed.to_wallet
            ? { to_wallet: { key: parsed.to_wallet, name: parsed.to_wallet } }
            : {}),
          is_split: parsed.is_split,
          split_person: parsed.split_person,
          split_type: parsed.split_type,
          tags: parsed.tags || [],
        },
      });
      toast.success(
        `Logged ${cFormat(parsed.amount, { currency })} · ${parsed.note}`
      );
      setInput("");
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to log transaction");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Quick Add"
      subtitle="Type a natural phrase or math expression, then press Enter."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSave} className="flex flex-col gap-4">
        <div className="flex items-center gap-2 bg-surface-elevated border border-line-focus rounded-2xl px-4 py-3">
          <BiBoltCircle size={20} className="text-accent shrink-0" />
          <input
            type="text"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. 180 iced coffee or 1200/3 dinner split rahul"
            className="w-full bg-transparent text-sm sm:text-base text-ink-primary placeholder:text-ink-placeholder focus:outline-none"
          />
        </div>

        {parsed ? (
          <div className="bg-surface rounded-xl border border-line-subtle p-3.5 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-1 rounded-full font-medium tabular-nums ${
                parsed.type === "income"
                  ? "bg-green-10 text-green-100"
                  : parsed.type === "transfer"
                  ? "bg-tint text-ink-primary"
                  : "bg-red-10 text-red-100"
              }`}
            >
              {parsed.type === "income" ? "+" : parsed.type === "transfer" ? "" : "-"}
              {cFormat(parsed.amount, { currency })}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface-elevated border border-line-subtle text-ink-primary">
              {parsed.note}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface-elevated border border-line-subtle text-ink-secondary">
              {parsed.category}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface-elevated border border-line-subtle text-ink-muted">
              {parsed.wallet}
              {parsed.to_wallet ? ` → ${parsed.to_wallet}` : ""}
            </span>
            {parsed.is_split && parsed.split_person && (
              <span className="px-2.5 py-1 rounded-full bg-accent-soft text-accent">
                Split: {parsed.split_person}
              </span>
            )}
            {parsed.tags?.map((t) => (
              <span
                key={t}
                className="px-2 py-1 rounded-full bg-tint text-ink-subtle"
              >
                #{t}
              </span>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-ink-subtle mr-1">Try:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setInput(ex)}
                className="px-2.5 py-1 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-[11px] text-ink-muted cursor-pointer transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullForm(parsed || undefined);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-body cursor-pointer transition-colors"
          >
            <BiEditAlt size={14} />
            <span>Open full form</span>
          </button>

          <button
            type="submit"
            disabled={!parsed || saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-cta hover:bg-cta-hover text-cta-ink text-xs sm:text-sm font-medium cursor-pointer transition-colors disabled:opacity-50"
          >
            <span>{saving ? "Saving..." : "Log Now"}</span>
            <BiRightArrowAlt size={16} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
