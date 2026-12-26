"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BiCheckCircle,
  BiChevronDown,
  BiCoinStack,
  BiCopy,
  BiGitMerge,
  BiHistory,
  BiPlus,
  BiSearch,
  BiTimeFive,
  BiTrendingDown,
  BiUser,
  BiUserCheck,
  BiWallet,
} from "react-icons/bi";
import { KpiCard } from "@/app/components/ui/WorkspacePrimitives";
import { STAGGER_CONTAINER } from "@/app/utils/motion";
import { toast } from "sonner";
import { cFormat } from "@/app/utils/currencyFormat";
import { formatDateLabel } from "@/app/utils/dateBounds";
import {
  usePlanningMutations,
  useWalletsQuery,
} from "@/app/hooks/useFinanceData";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import AddTransactionSidebar from "@/app/(dashboard)/components/AddTransactionSidebar";
import DebtsBarChart from "@/app/components/charts/DebtsBarChart";
import ContactDetailPane from "./ContactDetailPane";
import Dropdown from "@/app/components/Dropdown";
import Modal from "@/app/components/Modal";
import DatePicker from "@/app/components/DatePicker";

const STATUS_OPTIONS = [
  { key: "all", name: "All Status" },
  { key: "owes_you", name: "Owes You" },
  { key: "you_owe", name: "You Owe" },
  { key: "settled", name: "Settled" },
];

export default function DebtsSection({ planning, currency }) {
  const debts = useMemo(() => {
    const raw = planning?.debtsSummary || {};
    const rawContacts = raw.contacts || raw.byPerson || [];
    const normalizedContacts = rawContacts.map((c) => ({
      ...c,
      name: c.name || c.person || "Unknown",
    }));
    const totalOwedToYou =
      raw.totalOwedToYou ??
      normalizedContacts.reduce((s, c) => s + (c.balance > 0 ? c.balance : 0), 0);
    const totalYouOwe =
      raw.totalYouOwe ??
      normalizedContacts.reduce((s, c) => s + (c.balance < 0 ? Math.abs(c.balance) : 0), 0);
    const owedToYouCount =
      raw.owedToYouCount ?? normalizedContacts.filter((c) => c.balance > 0).length;
    const youOweCount =
      raw.youOweCount ?? normalizedContacts.filter((c) => c.balance < 0).length;

    return {
      totalLent: raw.totalLent || 0,
      totalBorrowed: raw.totalBorrowed || 0,
      totalSettled: raw.totalSettled || 0,
      totalOwedToYou,
      totalYouOwe,
      owedToYouCount,
      youOweCount,
      netBalance: raw.netBalance ?? totalOwedToYou - totalYouOwe,
      contacts: normalizedContacts,
      openDebtsCount:
        raw.openDebtsCount ??
        normalizedContacts.filter((c) => c.balance !== 0).length,
      history:
        raw.history ||
        normalizedContacts
          .flatMap((p) =>
            (p.transactions || []).map((t) => ({
              ...t,
              person: p.name,
            }))
          )
          .sort((a, b) => new Date(b.date) - new Date(a.date)),
    };
  }, [planning?.debtsSummary]);

  const { recordRepayment, mergeContacts } = usePlanningMutations();
  const { data: wallets = [] } = useWalletsQuery();
  const { open } = useRhsSidebarStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "owes_you" | "you_owe" | "settled"
  const [activeTab, setActiveTab] = useState("contacts"); // "contacts" | "activity"
  const [showSettled, setShowSettled] = useState(false);
  const [upiId, setUpiId] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem("fintrack_upi_id") || "";
  });

  // Merge Contacts Modal state
  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");

  // Repayment Modal state
  const [repayModalOpen, setRepayModalOpen] = useState(false);
  const [repayTargetBalance, setRepayTargetBalance] = useState(0);
  const [repayForm, setRepayForm] = useState({
    person: "",
    amount: "",
    wallet: wallets[0]?.name || "Cash",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const walletOptions = useMemo(
    () => wallets.map((w) => ({ key: w.name, name: w.name })),
    [wallets]
  );

  const filteredContacts = useMemo(() => {
    let list = debts.contacts || [];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") {
      list = list.filter((c) => c.status === statusFilter);
    }
    return list;
  }, [debts.contacts, search, statusFilter]);

  const buildContactHistory = (contactName) => {
    const rawList = (debts.history || []).filter(
      (h) => h.person?.toLowerCase() === String(contactName || "").toLowerCase()
    );
    const chrono = [...rawList].sort(
      (a, b) =>
        new Date(a.date || a.createdAt || 0).getTime() -
        new Date(b.date || b.createdAt || 0).getTime()
    );
    let running = 0;
    const balById = new Map();
    for (const h of chrono) {
      const role = h.role || h.type;
      const amt = Number(h.amount) || 0;
      const settled = Boolean(h.settled);
      if (role === "lent" && !settled) running += amt;
      else if (role === "borrowed" && !settled) running -= amt;
      else if (role === "settlement") running -= amt;
      running = Math.round(running * 100) / 100;
      balById.set(h.id, running);
    }
    return rawList.map((h) => ({ ...h, runningBalance: balById.get(h.id) ?? 0 }));
  };

  const openTransactionInSidebar = (h) => {
    const role = h.role || h.type;
    const dateRaw = h.date || h.createdAt;
    open(AddTransactionSidebar, {
      transaction: {
        id: h.id,
        type: h.txType || "expense",
        amount: h.amount,
        original_date: dateRaw ? new Date(dateRaw) : new Date(),
        wallet: h.wallet || "",
        category: h.category || "Uncategorized",
        subcategory: h.subcategory || null,
        payee: h.payee || "",
        note: h.note || "",
        tags: Array.isArray(h.tags) ? h.tags : [],
        is_split: true,
        split_person: h.split_person || h.person || "",
        split_type: role || "lent",
        settled: Boolean(h.settled),
        exclude_from_totals: Boolean(h.exclude_from_totals),
        full_transaction: h.full_transaction || {},
      },
    });
  };

  const openContactDrawer = (contact) => {
    const contactHistory = buildContactHistory(contact.name);
    open(ContactDetailPane, {
      title: contact.name,
      contact,
      history: contactHistory,
      currency,
      onCopySummary: handleCopySettlementSummary,
      onRepay: openRepayForContact,
      onAddDebt: (c) =>
        open(AddTransactionSidebar, {
          initialValues: {
            is_split: true,
            split_person: c?.name || "",
          },
        }),
      onSelectTransaction: openTransactionInSidebar,
    });
  };

  const openRepayForContact = (contact) => {
    const absBal = Math.abs(Number(contact.balance) || 0);
    setRepayTargetBalance(absBal);
    setRepayForm({
      person: contact.name,
      amount: absBal > 0 ? String(absBal) : "",
      wallet: wallets[0]?.name || "Cash",
      date: new Date().toISOString().slice(0, 10),
      note: `Repayment from ${contact.name}`,
    });
    setRepayModalOpen(true);
  };

  const handleCopySettlementSummary = async (contact) => {
    const absBal = Math.abs(Number(contact.balance) || 0);
    const statusText =
      contact.balance > 0
        ? `owes you ${cFormat(absBal, { currency })}`
        : contact.balance < 0
        ? `you owe ${cFormat(absBal, { currency })}`
        : "is settled (0 balance)";
    const cleanUpi = upiId.trim();
    const upiLine =
      contact.balance > 0 && cleanUpi
        ? `• Pay via UPI: upi://pay?pa=${encodeURIComponent(cleanUpi)}&am=${absBal}&cu=${currency}`
        : null;
    const text = [
      `Hey ${contact.name}, here's our split summary:`,
      `• Balance: ${contact.name} ${statusText}`,
      `• Total Lent: ${cFormat(contact.lent || 0, { currency })}`,
      `• Total Borrowed: ${cFormat(contact.borrowed || 0, { currency })}`,
      `• Settled: ${cFormat(contact.settled || 0, { currency })}`,
      ...(upiLine ? [upiLine] : []),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied settlement summary for ${contact.name}`);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleSaveRepayment = async (e) => {
    e.preventDefault();
    if (!repayForm.person.trim()) {
      toast.error("Please specify a contact person");
      return;
    }
    const amount = Number(repayForm.amount);
    if (!amount || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    try {
      await recordRepayment.mutateAsync({
        person: repayForm.person.trim(),
        amount,
        wallet: repayForm.wallet || "Cash",
        date: repayForm.date || new Date().toISOString().slice(0, 10),
        note: repayForm.note.trim() || `Debt settlement with ${repayForm.person.trim()}`,
      });
      toast.success(`Recorded ${cFormat(amount, { currency })} settlement with ${repayForm.person.trim()}`);
      setRepayModalOpen(false);
    } catch (err) {
      toast.error(err.message || "Failed to record repayment");
    }
  };

  const handleMergeContacts = async (e) => {
    e.preventDefault();
    if (!mergeSource || !mergeTarget) {
      toast.error("Select both contacts to merge");
      return;
    }
    if (mergeSource === mergeTarget) {
      toast.error("Source and target contacts must be different");
      return;
    }
    try {
      const res = await mergeContacts.mutateAsync({
        sourcePerson: mergeSource,
        targetPerson: mergeTarget,
      });
      const count = res?.data?.merged ?? res?.merged ?? 0;
      toast.success(
        `Merged ${count} ${count === 1 ? "transaction" : "transactions"} from ${mergeSource} into ${mergeTarget}`
      );
      setMergeModalOpen(false);
      setMergeSource("");
      setMergeTarget("");
    } catch (err) {
      toast.error(err.message || "Failed to merge contacts");
    }
  };

  const handleAddNewDebt = () => {
    open(AddTransactionSidebar, {
      initialValues: {
        is_split: true,
        split_person: "",
      },
    });
  };

  const lentTotal = Number(debts.totalLent) || 0;
  const borrowedTotal = Number(debts.totalBorrowed) || 0;

  const activeContacts = useMemo(
    () =>
      filteredContacts
        .filter((c) => Number(c.balance) !== 0)
        .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)),
    [filteredContacts]
  );

  const settledContacts = useMemo(
    () => filteredContacts.filter((c) => Number(c.balance) === 0),
    [filteredContacts]
  );

  const renderContactRow = (contact) => {
    const isOwed = contact.balance > 0;
    const isOwes = contact.balance < 0;
    const isSettled = contact.balance === 0;
    const hasUpiReminder = isOwed && Boolean(upiId.trim());

    return (
      <div
        key={contact.name}
        className="group px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-hover/45 transition-colors"
      >
        <button
          type="button"
          className="flex items-center gap-3 min-w-0 cursor-pointer grow text-left"
          onClick={() => openContactDrawer(contact)}
        >
          <div className="w-9 h-9 rounded-full bg-tint text-ink-secondary flex items-center justify-center shrink-0">
            <BiUser size={16} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-ink-primary truncate">
              {contact.name}
            </div>
            <div className="text-[11px] text-ink-subtle flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 tabular-nums">
              <span>Lent {cFormat(contact.lent, { currency, decimals: 0 })}</span>
              <span className="text-ink-faint">•</span>
              <span>Borrowed {cFormat(contact.borrowed, { currency, decimals: 0 })}</span>
              {Number(contact.repaid) > 0 && (
                <>
                  <span className="text-ink-faint">•</span>
                  <span className="text-info-100/90">
                    Repaid {cFormat(contact.repaid, { currency, decimals: 0 })}
                  </span>
                </>
              )}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => handleCopySettlementSummary(contact)}
              title={
                hasUpiReminder
                  ? "Remind via UPI (copy summary + link)"
                  : "Copy settlement summary"
              }
              className="p-1.5 hover:bg-surface-elevated text-ink-muted hover:text-ink-primary rounded-lg cursor-pointer transition-colors"
            >
              <BiCopy size={14} />
            </button>
            <button
              type="button"
              onClick={() => openRepayForContact(contact)}
              className="px-2.5 py-1 bg-surface-elevated hover:bg-tint-hover border border-line-subtle text-ink-primary text-[11px] rounded-lg font-medium cursor-pointer transition-colors"
            >
              Settle
            </button>
          </div>

          <div className="text-right tabular-nums min-w-[82px]">
            <div
              className={`text-sm font-medium ${
                isOwed
                  ? "text-green-100"
                  : isOwes
                  ? "text-red-100"
                  : "text-ink-subtle"
              }`}
            >
              {isOwed ? `+${cFormat(contact.balance, { currency, decimals: 0 })}` : ""}
              {isOwes ? `-${cFormat(Math.abs(contact.balance), { currency, decimals: 0 })}` : ""}
              {isSettled ? "Settled" : ""}
            </div>
            <span className="text-[11px] text-ink-faint block">
              {isOwed ? "Owes you" : isOwes ? "You owe" : "No balance"}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Rail: Single Unified Summary Card + Balance Chart */}
      <div className="lg:col-span-4 lg:sticky lg:top-5 flex flex-col gap-4">
        <div className="ui-card p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-ink-subtle">Net balance</span>
            <span
              className={`text-3xl font-medium tabular-nums tracking-tight ${
                debts.netBalance > 0
                  ? "text-green-100"
                  : debts.netBalance < 0
                  ? "text-red-100"
                  : "text-ink-primary"
              }`}
            >
              {debts.netBalance >= 0 ? "+" : "-"}
              {cFormat(Math.abs(debts.netBalance), { currency, decimals: 0 })}
            </span>
            <span className="text-xs text-ink-faint">
              {debts.netBalance > 0
                ? "Others owe you in net"
                : debts.netBalance < 0
                ? "You owe others in net"
                : "All peer loans settled"}
            </span>
          </div>

          {/* Lent / Borrowed totals */}
          <div className="pt-3 border-t border-line-faint">
            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div className="flex flex-col">
                <span className="text-[11px] text-ink-faint">Total lent</span>
                <span className="text-sm font-medium text-green-100">
                  +{cFormat(lentTotal, { currency, decimals: 0 })}
                </span>
              </div>
              <div className="flex flex-col text-right">
                <span className="text-[11px] text-ink-faint">Total borrowed</span>
                <span className="text-sm font-medium text-red-100">
                  -{cFormat(borrowedTotal, { currency, decimals: 0 })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-line-faint text-xs text-ink-subtle tabular-nums">
            <span>{debts.openDebtsCount} open balances</span>
            <span>{debts.contacts.length} contacts</span>
          </div>
        </div>

        {debts.contacts?.some((c) => Math.abs(c.balance) > 0) && (
          <div className="ui-card p-5 flex flex-col gap-3">
            <span className="text-xs font-medium text-ink-secondary">
              Net balance by contact
            </span>
            <DebtsBarChart contacts={debts.contacts} currency={currency} height={220} />
          </div>
        )}
      </div>

      {/* Right Workspace: Unified Contacts / Activity Card (top-aligned with left rail) */}
      <div className="lg:col-span-8 ui-card flex flex-col min-w-0 overflow-hidden">
        {/* Card Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-line-faint">
          <div className="inline-flex items-center bg-surface border border-line-subtle p-0.5 rounded-xl gap-0.5 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("contacts")}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                activeTab === "contacts"
                  ? "bg-surface-elevated text-ink-primary font-medium"
                  : "text-ink-subtle hover:text-ink-primary"
              }`}
            >
              Contacts ({debts.contacts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("activity")}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                activeTab === "activity"
                  ? "bg-surface-elevated text-ink-primary font-medium"
                  : "text-ink-subtle hover:text-ink-primary"
              }`}
            >
              Activity ({debts.history.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "contacts" && (
              <>
                <div className="flex items-center gap-2 bg-surface border border-line-subtle rounded-lg px-3 py-1.5 text-xs focus-within:border-line-strong transition-colors">
                  <BiSearch className="text-ink-subtle shrink-0" size={14} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter..."
                    className="bg-transparent text-ink-primary placeholder:text-ink-placeholder focus:outline-none w-24 sm:w-28 text-xs"
                  />
                </div>
                <div className="w-28 sm:w-32">
                  <Dropdown
                    ariaLabel="Filter contacts by debt status"
                    options={STATUS_OPTIONS}
                    value={{
                      key: statusFilter,
                      name:
                        STATUS_OPTIONS.find((o) => o.key === statusFilter)?.name ||
                        "All Status",
                    }}
                    onChange={(opt) => setStatusFilter(opt.key)}
                    triggerClass="w-full flex items-center justify-between gap-2 bg-surface border border-line-subtle hover:bg-surface-hover text-xs text-ink-body px-3 py-1.5 rounded-lg focus:outline-none cursor-pointer transition-colors"
                  />
                </div>
              </>
            )}

            {activeTab === "contacts" && debts.contacts.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  setMergeSource("");
                  setMergeTarget("");
                  setMergeModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-line-subtle text-xs text-ink-secondary hover:text-ink-primary inline-flex items-center gap-1 cursor-pointer transition-colors"
                title="Merge duplicate contacts"
              >
                <BiGitMerge size={14} />
                <span>Merge</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleAddNewDebt}
              className="ui-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <BiPlus size={15} />
              <span>Add</span>
            </button>
          </div>
        </div>

        {/* Summary Strip: Total owed to you / Total you owe / Net position */}
        {activeTab === "contacts" && debts.contacts.length > 0 && (
          <div className="grid grid-cols-3 divide-x divide-line-faint border-b border-line-faint bg-surface/40 text-xs tabular-nums">
            <div className="px-4 py-2.5 flex flex-col gap-0.5">
              <span className="text-[11px] text-ink-faint">Total owed to you</span>
              <span className="text-sm font-medium text-green-100">
                +{cFormat(debts.totalOwedToYou, { currency, decimals: 0 })}
              </span>
            </div>
            <div className="px-4 py-2.5 flex flex-col gap-0.5">
              <span className="text-[11px] text-ink-faint">Total you owe</span>
              <span className="text-sm font-medium text-red-100">
                -{cFormat(debts.totalYouOwe, { currency, decimals: 0 })}
              </span>
            </div>
            <div className="px-4 py-2.5 flex flex-col gap-0.5">
              <span className="text-[11px] text-ink-faint">Net position</span>
              <span
                className={`text-sm font-medium ${
                  debts.netBalance > 0
                    ? "text-green-100"
                    : debts.netBalance < 0
                    ? "text-red-100"
                    : "text-ink-primary"
                }`}
              >
                {debts.netBalance > 0 ? "+" : debts.netBalance < 0 ? "-" : ""}
                {cFormat(Math.abs(debts.netBalance), { currency, decimals: 0 })}
              </span>
            </div>
          </div>
        )}

        {activeTab === "contacts" ? (
          filteredContacts.length === 0 ? (
            <div className="py-14 text-center text-sm text-ink-subtle">
              No contacts or active debts recorded yet.
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-line-faint">
              {activeContacts.map(renderContactRow)}

              {settledContacts.length > 0 && (
                <>
                  {statusFilter === "settled" ? (
                    settledContacts.map(renderContactRow)
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowSettled((prev) => !prev)}
                        className="w-full px-5 py-2.5 flex items-center justify-between text-xs text-ink-subtle hover:text-ink-primary hover:bg-surface-hover/35 transition-colors cursor-pointer"
                      >
                        <span>
                          Settled contacts ({settledContacts.length})
                        </span>
                        <BiChevronDown
                          size={15}
                          className={`transition-transform duration-150 ${
                            showSettled ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {showSettled && settledContacts.map(renderContactRow)}
                    </>
                  )}
                </>
              )}

              {/* Quiet UPI reminder setting tucked cleanly into footer */}
              <div className="px-5 py-3 bg-surface/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-faint">
                <span>Click any contact to inspect graph &amp; full timeline</span>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUpiId(val);
                    if (typeof window !== "undefined") {
                      window.localStorage.setItem("fintrack_upi_id", val);
                    }
                  }}
                  placeholder="Your UPI ID (for reminders)"
                  className="bg-surface border border-line-faint rounded-lg px-2.5 py-1 text-[11px] text-ink-secondary placeholder:text-ink-faint focus:outline-none focus:border-line-subtle w-48"
                />
              </div>
            </div>
          )
        ) : debts.history.length === 0 ? (
          <div className="py-14 text-center text-sm text-ink-subtle">
            No debt activity recorded yet.
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-line-faint">
            {debts.history.map((h) => {
              const role = h.role || h.type;
              const isLent = role === "lent";
              const isSettlement = role === "settlement";
              const isCredit = h.txType === "income";
              const dateRaw = h.date || h.createdAt;
              const dateLabel = dateRaw ? formatDateLabel(dateRaw) : "No date";
              const walletLabel = h.wallet || "Wallet";
              const personName = h.person || "Contact";
              const eventTitle = isSettlement
                ? `${personName} repaid you`
                : isLent
                ? `You lent ${personName}`
                : `${personName} lent you`;

              return (
                <button
                  type="button"
                  key={h.id}
                  onClick={() => openTransactionInSidebar(h)}
                  className="w-full text-left px-5 py-3.5 hover:bg-surface-hover/45 transition-colors flex items-start justify-between gap-3 text-xs cursor-pointer"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-sm font-medium text-ink-primary truncate">
                      {eventTitle}
                    </span>
                    <span className="text-xs text-ink-subtle truncate">
                      {h.note || (isSettlement ? "Settlement payment" : "Split entry")}
                    </span>
                    <span className="text-[11px] text-ink-faint">
                      {dateLabel} • {walletLabel} • {isCredit ? "Credited" : "Debited"}
                    </span>
                  </div>

                  <span
                    className={`text-sm font-medium tabular-nums shrink-0 ${
                      isSettlement
                        ? "text-info-100"
                        : isLent
                        ? "text-green-100"
                        : "text-red-100"
                    }`}
                  >
                    {isLent ? "+" : "-"}
                    {cFormat(h.amount, { currency })}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Merge Duplicate Contacts Modal */}
      <Modal
        isOpen={mergeModalOpen}
        onClose={() => setMergeModalOpen(false)}
        title="Merge Duplicate Contacts"
        subtitle="Combine all split transactions from one contact into another."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleMergeContacts} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Merge from (will be removed)</label>
            <Dropdown
              ariaLabel="Source contact to merge"
              placeholder="Select duplicate contact"
              options={debts.contacts.map((c) => ({
                key: c.name,
                name: `${c.name} (${c.transactionCount || c.transactions?.length || 0} txns)`,
              }))}
              value={mergeSource}
              onChange={(opt) => setMergeSource(opt.key)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Merge into (kept)</label>
            <Dropdown
              ariaLabel="Target contact to keep"
              placeholder="Select target contact"
              options={debts.contacts
                .filter((c) => c.name !== mergeSource)
                .map((c) => ({
                  key: c.name,
                  name: `${c.name} (${c.transactionCount || c.transactions?.length || 0} txns)`,
                }))}
              value={mergeTarget}
              onChange={(opt) => setMergeTarget(opt.key)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMergeModalOpen(false)}
              className="px-4 py-2 rounded-full text-sm bg-surface-elevated text-ink-body hover:bg-surface-hover cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!mergeSource || !mergeTarget || mergeContacts.isPending}
              className="px-5 py-2 rounded-full text-sm font-medium bg-cta text-cta-ink hover:bg-cta-hover cursor-pointer transition-all disabled:opacity-50"
            >
              {mergeContacts.isPending ? "Merging..." : "Merge Contacts"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Repayment Modal */}
      <Modal
        isOpen={repayModalOpen}
        onClose={() => setRepayModalOpen(false)}
        title="Record Debt Settlement"
        subtitle="Log a repayment or settlement transaction for a contact."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveRepayment} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Contact / Person</label>
            <input
              type="text"
              value={repayForm.person}
              onChange={(e) =>
                setRepayForm((prev) => ({ ...prev, person: e.target.value }))
              }
              placeholder="e.g. Rahul or Priya"
              className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-line-focus"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Amount (Partial or Full)</label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={repayForm.amount}
                onChange={(e) =>
                  setRepayForm((prev) => ({ ...prev, amount: e.target.value }))
                }
                placeholder="0.00"
                className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-line-focus"
              />
              {repayTargetBalance > 0 && (
                <div className="flex items-center gap-1.5">
                  {[25, 50, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setRepayForm((prev) => ({
                          ...prev,
                          amount: String(
                            Math.round(repayTargetBalance * (pct / 100) * 100) / 100
                          ),
                        }))
                      }
                      className="px-2 py-0.5 rounded-full bg-surface border border-line-subtle hover:bg-tint text-[11px] text-ink-muted cursor-pointer"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-ink-subtle">Settled Via Wallet</label>
              <Dropdown
                options={walletOptions}
                value={repayForm.wallet}
                onChange={(opt) =>
                  setRepayForm((prev) => ({ ...prev, wallet: opt.key }))
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Settlement Date</label>
            <DatePicker
              value={repayForm.date}
              onChange={(val) =>
                setRepayForm((prev) => ({ ...prev, date: val }))
              }
              placeholder="Select settlement date"
              align="right"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-ink-subtle">Note (Optional)</label>
            <input
              type="text"
              value={repayForm.note}
              onChange={(e) =>
                setRepayForm((prev) => ({ ...prev, note: e.target.value }))
              }
              placeholder="e.g. Paid via GPay"
              className="bg-surface-elevated border border-line rounded-xl px-4 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-line-focus"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRepayModalOpen(false)}
              className="px-4 py-2 rounded-full text-sm bg-surface-elevated text-ink-body hover:bg-surface-hover cursor-pointer transition-all active:scale-[0.97]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={recordRepayment.isPending}
              className="px-5 py-2 rounded-full text-sm font-medium bg-cta text-cta-ink hover:bg-cta-hover cursor-pointer transition-all active:scale-[0.97] disabled:opacity-60"
            >
              {recordRepayment.isPending ? "Recording..." : "Record Settlement"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
