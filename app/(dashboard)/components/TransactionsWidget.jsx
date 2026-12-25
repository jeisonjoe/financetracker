"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BiCalendar,
  BiCheckCircle,
  BiChevronDown,
  BiCopy,
  BiDownload,
  BiEdit,
  BiListUl,
  BiReceipt,
  BiSearch,
  BiTag,
  BiTransfer,
  BiTrash,
  BiUserPlus,
  BiX,
} from "react-icons/bi";
import TransactionsCalendarView from "./TransactionsCalendarView";
import CategoryQuickPicker from "./CategoryQuickPicker";
import RenderIcon from "@/app/components/RenderIcon";
import {
  buildCategoryVisualLookup,
  resolveCategoryVisual,
} from "@/app/utils/categoryVisuals";
import { toast } from "sonner";
import { cFormat } from "@/app/utils/currencyFormat";
import {
  exportTransactionsAsCsv,
  exportTransactionsAsJson,
  exportTransactionsAsXlsx,
} from "@/app/utils/exportTransactions";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import {
  useAnalytics,
  useCategoriesQuery,
  useCategoryMutations,
  useTransactionMutations,
  useTransactionsInfinite,
  useWalletsQuery,
} from "@/app/hooks/useFinanceData";
import { useAuth } from "@/app/contexts/AuthContext";
import ActionModal from "@/app/components/ActionModal";
import Dropdown from "@/app/components/Dropdown";
import Checkbox from "@/app/components/Checkbox";
import AddTransactionSidebar from "./AddTransactionSidebar";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import {
  getPeriodDateBounds,
  getPeriodKeyForMonth,
  parseLocalDate,
  toIsoDate,
} from "@/app/utils/dateBounds";

function mapTransaction(txn) {
  const txMeta = txn.transaction || {};
  const createdDate = new Date(txn.created_at);
  return {
    id: txn.id,
    type: txn.type,
    original_date: createdDate,
    date: createdDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    iso_date: toIsoDate(createdDate),
    amount: txn.amount,
    category:
      txn.category ||
      (typeof txMeta.category === "string"
        ? txMeta.category
        : txMeta.category?.name) ||
      "Uncategorized",
    subcategory:
      txn.subcategory ||
      (typeof txMeta.subcategory === "string"
        ? txMeta.subcategory
        : txMeta.subcategory?.name) ||
      null,
    wallet:
      txn.wallet ||
      (typeof txMeta.wallet === "string"
        ? txMeta.wallet
        : txMeta.wallet?.name) ||
      "Cash",
    to_wallet:
      txn.to_wallet ||
      (typeof txMeta.to_wallet === "string"
        ? txMeta.to_wallet
        : txMeta.to_wallet?.name) ||
      "",
    note: txn.note || txMeta.note || "",
    payee: txn.payee || txMeta.payee || "",
    closing_balance: txMeta.closing_balance ?? null,
    splits: Array.isArray(txn.splits)
      ? txn.splits
      : Array.isArray(txMeta.splits)
      ? txMeta.splits
      : [],
    tags: Array.isArray(txn.tags)
      ? txn.tags
      : Array.isArray(txMeta.tags)
      ? txMeta.tags
      : [],
    is_adjustment: Boolean(txn.is_adjustment || txMeta.is_adjustment),
    is_reimbursable: Boolean(txn.is_reimbursable || txMeta.is_reimbursable),
    is_split: Boolean(txn.is_split || txMeta.is_split),
    split_person: txn.split_person || txMeta.split_person || null,
    split_type: txn.split_type || txMeta.split_type || null,
    settled: Boolean(txn.settled || txMeta.settled),
    recurring_id: txn.recurring_id || txMeta.recurring_id || null,
    full_transaction: txMeta,
  };
}

export default function TransactionsWidget({
  showSearch = false,
  showFilters = false,
  compact = false,
  pageSize = 20,
  excludeTransfers = true,
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const urlCategory = searchParams?.get("category") || "";
  const [filter, setFilter] = useState("");
  const [walletFilter, setWalletFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(urlCategory);
  const [tagFilter, setTagFilter] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);
  const [inlineCategoryRowId, setInlineCategoryRowId] = useState(null);
  const [bulkMenuOpen, setBulkMenuOpen] = useState(null); // "category" | "mark" | "friend" | null
  const [friendName, setFriendName] = useState("");
  const [friendSplitType, setFriendSplitType] = useState("lent");
  const [exportOpen, setExportOpen] = useState(false);
  const [viewMode, setViewMode] = useState("list"); // "list" | "calendar"
  const bulkBarRef = useRef(null);

  useEffect(() => {
    if (urlCategory && urlCategory !== categoryFilter) {
      setCategoryFilter(urlCategory);
    }
  }, [urlCategory]);

  const { open } = useRhsSidebarStore();
  const { deleteTransaction, bulkActionTransactions } = useTransactionMutations();
  const { data: wallets = [] } = useWalletsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { user } = useAuth();
  const currency = user?.currency || "INR";

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { period, setPeriod } = useGlobalPeriod();
  const { data: periodAnalytics } = useAnalytics(period);
  const dateBounds = useMemo(() => {
    if (period === "salary_cycle" && periodAnalytics?.salaryCycle?.lastSalaryDate) {
      return {
        startDate: String(periodAnalytics.salaryCycle.lastSalaryDate).slice(0, 10),
        endDate: String(periodAnalytics.salaryCycle.nextSalaryDate || "").slice(0, 10) || null,
      };
    }
    return getPeriodDateBounds(period);
  }, [period, periodAnalytics?.salaryCycle]);

  const activeCalendarMonthDate = useMemo(() => {
    if (dateBounds.startDate) {
      const parsed = parseLocalDate(dateBounds.startDate);
      if (parsed) return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [dateBounds.startDate]);

  const knownFriends = useMemo(() => {
    const byPerson = periodAnalytics?.splitsSummary?.byPerson || [];
    return byPerson.map((p) => p.person).filter(Boolean).slice(0, 8);
  }, [periodAnalytics?.splitsSummary?.byPerson]);

  const categoryLookup = useMemo(
    () => buildCategoryVisualLookup(categories),
    [categories]
  );

  const renderRowAvatar = (item) => {
    const isIncome = item.type === "income";
    const isTransfer = item.type === "transfer";
    if (isTransfer) {
      return (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-info-10 text-info-100 border border-info-100/20 flex items-center justify-center">
          <BiTransfer size={15} />
        </div>
      );
    }

    const visual = resolveCategoryVisual(item.category, {
      lookup: categoryLookup,
      subcategoryName: item.subcategory || "",
    });

    if (isIncome) {
      return (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-10 text-green-100 ring-1 ring-green-100/25 flex items-center justify-center">
          <RenderIcon
            icon={visual.icon}
            name={item.category || "Income"}
            props={{ className: "text-[15px]" }}
          />
        </div>
      );
    }

    if (visual.isUncategorized) {
      return (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-10 text-amber-100 flex items-center justify-center">
          <RenderIcon
            icon={null}
            name={item.category}
            props={{ className: "text-[15px]" }}
          />
        </div>
      );
    }

    return (
      <div
        className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
        style={{
          backgroundColor: `${visual.color}1f`,
          color: visual.color,
        }}
      >
        <RenderIcon
          icon={visual.icon}
          name={item.category}
          props={{ className: "text-[15px]" }}
        />
      </div>
    );
  };

  useEffect(() => {
    if (!bulkMenuOpen) return;
    const handleOutside = (e) => {
      if (bulkBarRef.current && !bulkBarRef.current.contains(e.target)) {
        setBulkMenuOpen(null);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setBulkMenuOpen(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [bulkMenuOpen]);

  const effectivePageSize = !compact && viewMode === "calendar" ? 500 : pageSize;

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useTransactionsInfinite({
    pageSize: effectivePageSize,
    type: filter,
    search: debouncedSearch,
    wallet: walletFilter,
    category: categoryFilter,
    tag: tagFilter,
    startDate: dateBounds.startDate,
    endDate: dateBounds.endDate,
  });

  const categoryFilterOptions = useMemo(() => {
    const parents = categories.filter((c) => !c.parent_id && !c.parentId);
    const children = categories.filter((c) => c.parent_id || c.parentId);
    const opts = [];
    for (const p of parents) {
      opts.push({ key: p.name, name: p.name });
      const subs = children.filter(
        (c) => String(c.parent_id || c.parentId) === String(p.id)
      );
      for (const s of subs) {
        opts.push({ key: s.name, name: s.name, isSub: true });
      }
    }
    return opts;
  }, [categories]);

  const items = useMemo(() => {
    if (!data?.pages) return [];
    const seen = new Set();
    const list = [];
    for (const page of data.pages) {
      for (const raw of page.items || []) {
        if (seen.has(raw.id)) continue;
        seen.add(raw.id);
        list.push(mapTransaction(raw));
      }
    }
    return list;
  }, [data]);

  const availableTags = useMemo(() => {
    const set = new Set();
    for (const item of items) {
      for (const t of item.tags || []) {
        set.add(t);
      }
    }
    return Array.from(set);
  }, [items]);

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((i) => i.id)));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
    setBulkMenuOpen(null);
  };

  const confirmBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      const ids = Array.from(selectedIds);
      await bulkActionTransactions.mutateAsync({ action: "delete", ids });
      toast.success(`Deleted ${ids.length} transactions`);
      setSelectedIds(new Set());
      setBulkMenuOpen(null);
    } catch (err) {
      toast.error(err.message || "Failed to delete selected transactions");
    } finally {
      setBulkDeleting(false);
      setBulkDeleteModalOpen(false);
    }
  };

  const handleBulkCategoryChange = async ({ category, subcategory = null }) => {
    if (!category || selectedIds.size === 0) return;
    try {
      const ids = Array.from(selectedIds);
      await bulkActionTransactions.mutateAsync({
        action: "update",
        ids,
        patch: { category, subcategory },
      });
      const label = subcategory ? `${category} › ${subcategory}` : category;
      toast.success(`Updated category to "${label}" for ${ids.length} items`);
      setSelectedIds(new Set());
      setBulkMenuOpen(null);
    } catch (err) {
      toast.error(err.message || "Failed to update category");
    }
  };

  const handleInlineCategoryChange = async (item, { category, subcategory = null }) => {
    setInlineCategoryRowId(null);
    if (!category) return;
    if (
      item.category === category &&
      (item.subcategory || null) === (subcategory || null)
    ) {
      return;
    }
    try {
      await bulkActionTransactions.mutateAsync({
        action: "update",
        ids: [item.id],
        patch: { category, subcategory },
      });
      const label = subcategory ? `${category} › ${subcategory}` : category;
      toast.success(`Moved to ${label}`);
    } catch (err) {
      toast.error(err.message || "Failed to update category");
    }
  };

  const handleBulkMarkAs = async (mode) => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    try {
      if (mode === "transfer") {
        await bulkActionTransactions.mutateAsync({
          action: "update",
          ids,
          patch: { type: "transfer", category: "Transfer", subcategory: null },
        });
        toast.success(`Marked ${ids.length} items as transfer`);
      } else if (mode === "reimbursable") {
        await bulkActionTransactions.mutateAsync({
          action: "update",
          ids,
          patch: { is_reimbursable: true, addTags: ["reimbursable"] },
        });
        toast.success(`Marked ${ids.length} items as reimbursable`);
      } else if (mode === "settled") {
        await bulkActionTransactions.mutateAsync({
          action: "update",
          ids,
          patch: { settled: true },
        });
        toast.success(`Marked ${ids.length} items as settled`);
      }
      setSelectedIds(new Set());
      setBulkMenuOpen(null);
    } catch (err) {
      toast.error(err.message || "Failed to update selected items");
    }
  };

  const handleBulkLinkFriend = async (e) => {
    e?.preventDefault();
    const clean = friendName.trim();
    if (!clean || selectedIds.size === 0) {
      toast.error("Enter a friend or contact name");
      return;
    }
    try {
      const ids = Array.from(selectedIds);
      await bulkActionTransactions.mutateAsync({
        action: "update",
        ids,
        patch: {
          is_split: true,
          split_person: clean,
          split_type: friendSplitType,
          settled: friendSplitType === "settlement",
        },
      });
      toast.success(`Linked ${ids.length} items to ${clean}`);
      setFriendName("");
      setBulkMenuOpen(null);
      setSelectedIds(new Set());
    } catch (err) {
      toast.error(err.message || "Failed to link friend");
    }
  };

  const handleExport = async (format) => {
    const exportList =
      selectedIds.size > 0 ? items.filter((i) => selectedIds.has(i.id)) : items;
    if (exportList.length === 0) {
      toast.error("No transactions to export");
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === "csv") exportTransactionsAsCsv(exportList, `fintrack-${stamp}.csv`);
    else if (format === "xlsx") await exportTransactionsAsXlsx(exportList, `fintrack-${stamp}.xlsx`);
    else exportTransactionsAsJson(exportList, `fintrack-${stamp}.json`);
    toast.success(`Exported ${exportList.length} transactions (${format.toUpperCase()})`);
    setExportOpen(false);
  };

  const handleDuplicate = (item) => {
    open(AddTransactionSidebar, {
      initialValues: {
        amount: item.amount,
        note: item.note ? `${item.note} (Copy)` : item.payee || "Copy",
        category: item.category,
        subcategory: item.subcategory,
        wallet: item.wallet,
        type: item.type,
        tags: item.tags,
      },
    });
  };

  const observerTarget = useRef(null);
  useEffect(() => {
    const el = observerTarget.current;
    if (!el || compact) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, compact]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTransaction.mutateAsync(deleteTarget.id);
      toast.success("Transaction deleted");
    } catch (err) {
      toast.error(err.message || "Failed to delete transaction");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleEdit = (item) => {
    open(AddTransactionSidebar, { transaction: item });
  };

  const groupedData = useMemo(() => {
    const groups = {};
    for (const item of items) {
      const key = item.iso_date || item.date;
      if (!groups[key]) {
        const d = item.original_date;
        const label =
          d instanceof Date && !Number.isNaN(d.getTime())
            ? d.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : item.date;
        groups[key] = { label, items: [] };
      }
      groups[key].items.push(item);
    }
    return groups;
  }, [items]);

  const filterTabs = [
    { key: "", label: "All" },
    { key: "income", label: "Income" },
    { key: "expense", label: "Expenses" },
    { key: "transfer", label: "Transfers" },
  ];

  const loading = isLoading || isFetchingNextPage;

  return (
    <>
      <div
        className={`flex flex-col gap-3 flex-1 min-h-0 ${
          compact ? "h-full" : ""
        }`}
      >
        <div className={`flex flex-col gap-2.5 shrink-0 ${!compact ? "pb-3 border-b border-line-faint" : ""}`}>
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center bg-surface border border-line-subtle p-0.5 rounded-xl gap-0.5 text-xs">
              {filterTabs.map((tab) => {
                const active = filter === tab.key;
                return (
                  <button
                    type="button"
                    key={tab.label}
                    onClick={() => setFilter(tab.key)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                      active
                        ? "bg-surface-elevated text-ink-primary font-medium"
                        : "text-ink-subtle hover:text-ink-primary"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {showSearch && (
                <div className="flex items-center gap-2 bg-surface border border-line-subtle px-3 py-1.5 rounded-xl w-full sm:w-56">
                  <BiSearch className="text-ink-subtle shrink-0" size={14} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search note or payee..."
                    className="bg-transparent text-xs text-ink-primary placeholder:text-ink-placeholder focus:outline-none w-full"
                  />
                </div>
              )}

              {!compact && (
                <div className="flex items-center bg-surface border border-line-subtle p-0.5 rounded-xl gap-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`px-2.5 py-1 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      viewMode === "list"
                        ? "bg-surface-elevated text-ink-primary font-medium"
                        : "text-ink-subtle hover:text-ink-primary"
                    }`}
                  >
                    <BiListUl size={14} />
                    <span className="hidden sm:inline">List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("calendar")}
                    className={`px-2.5 py-1 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      viewMode === "calendar"
                        ? "bg-surface-elevated text-ink-primary font-medium"
                        : "text-ink-subtle hover:text-ink-primary"
                    }`}
                  >
                    <BiCalendar size={14} />
                    <span className="hidden sm:inline">Calendar</span>
                  </button>
                </div>
              )}

              {!compact && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setExportOpen((p) => !p)}
                    className="inline-flex items-center gap-1.5 bg-surface border border-line-subtle hover:bg-surface-hover text-xs text-ink-secondary px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
                  >
                    <BiDownload size={14} />
                    <span>Export</span>
                  </button>
                  {exportOpen && (
                    <div className="absolute right-0 mt-1.5 w-36 bg-surface-elevated border border-line rounded-xl p-1 z-30 flex flex-col">
                      <button
                        type="button"
                        onClick={() => handleExport("csv")}
                        className="text-left px-3 py-1.5 text-xs text-ink-body hover:bg-tint-hover rounded-lg cursor-pointer"
                      >
                        CSV (.csv)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport("xlsx")}
                        className="text-left px-3 py-1.5 text-xs text-ink-body hover:bg-tint-hover rounded-lg cursor-pointer"
                      >
                        Excel (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport("json")}
                        className="text-left px-3 py-1.5 text-xs text-ink-body hover:bg-tint-hover rounded-lg cursor-pointer"
                      >
                        JSON (.json)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {showFilters && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="w-36 sm:w-40">
                <Dropdown
                  ariaLabel="Filter by account"
                  options={[
                    { key: "", name: "All Accounts" },
                    ...wallets.map((w) => ({ key: w.name, name: w.name })),
                  ]}
                  value={{
                    key: walletFilter,
                    name: walletFilter || "All Accounts",
                  }}
                  onChange={(opt) => setWalletFilter(opt.key)}
                  triggerClass="w-full flex items-center justify-between gap-2 bg-surface border border-line-subtle hover:bg-surface-hover text-xs text-ink-secondary px-3 py-1.5 rounded-xl focus:outline-none cursor-pointer transition-colors"
                />
              </div>

              <div className="w-40 sm:w-44">
                <Dropdown
                  ariaLabel="Filter by category"
                  menuClass="min-w-[200px]"
                  options={[
                    { key: "", name: "All Categories" },
                    ...categoryFilterOptions,
                  ]}
                  value={{
                    key: categoryFilter,
                    name: categoryFilter || "All Categories",
                  }}
                  onChange={(opt) => {
                    setCategoryFilter(opt.key);
                    if (pathname && searchParams) {
                      const nextParams = new URLSearchParams(searchParams.toString());
                      if (opt.key) {
                        nextParams.set("category", opt.key);
                      } else {
                        nextParams.delete("category");
                      }
                      const qs = nextParams.toString();
                      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
                    }
                  }}
                  triggerClass="w-full flex items-center justify-between gap-2 bg-surface border border-line-subtle hover:bg-surface-hover text-xs text-ink-secondary px-3 py-1.5 rounded-xl focus:outline-none cursor-pointer transition-colors"
                />
              </div>

              {availableTags.length > 0 && (
                <div className="w-32 sm:w-40">
                  <Dropdown
                    ariaLabel="Filter by tag"
                    options={[
                      { key: "", name: "All Tags" },
                      ...availableTags.map((t) => ({ key: t, name: `#${t}` })),
                    ]}
                    value={{
                      key: tagFilter,
                      name: tagFilter ? `#${tagFilter}` : "All Tags",
                    }}
                    onChange={(opt) => setTagFilter(opt.key)}
                    triggerClass="w-full flex items-center justify-between gap-2 bg-surface border border-line-subtle hover:bg-surface-hover text-xs text-ink-secondary px-3 py-1.5 rounded-xl focus:outline-none cursor-pointer transition-colors"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {compact ? (
          <div className="flex flex-col divide-y divide-line-faint border-t border-line-faint -mx-2">
            {items.slice(0, 6).map((item) => {
              const isIncome = item.type === "income";
              const isTransfer = item.type === "transfer";
              const amountClass = isIncome
                ? "text-green-100"
                : isTransfer
                ? "text-info-100/80"
                : "text-ink-primary";
              const sign = isIncome ? "+" : isTransfer ? "" : "-";
              let title =
                item.payee &&
                item.payee !== "Unknown" &&
                item.payee !== "Transfer"
                  ? item.payee
                  : item.note || "Transaction";
              if (title.length > 40) title = `${title.substring(0, 40)}...`;
              const shortDate = item.original_date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              });
              const shortWallet = item.wallet;
              const isPickerOpen = inlineCategoryRowId === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => handleEdit(item)}
                  className="group relative w-full flex items-center justify-between gap-2.5 px-2 py-2.5 rounded-lg hover:bg-surface-hover/60 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderRowAvatar(item)}
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-medium text-ink-primary truncate">
                        {title}
                      </span>
                      <span className="text-[11px] text-ink-subtle truncate">
                        {shortWallet} · {item.category} · {shortDate}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Subtle hover inline actions */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`hidden sm:flex items-center gap-0.5 transition-opacity ${
                        isPickerOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      <div className="relative">
                        <button
                          type="button"
                          title="Edit Category"
                          onClick={() =>
                            setInlineCategoryRowId((prev) =>
                              prev === item.id ? null : item.id
                            )
                          }
                          className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-tint-hover cursor-pointer transition-colors"
                        >
                          <BiTag size={13} />
                        </button>
                        {isPickerOpen && (
                          <CategoryQuickPicker
                            categories={categories}
                            currentCategory={item.category}
                            currentSubcategory={item.subcategory || ""}
                            onSelect={(choice) =>
                              handleInlineCategoryChange(item, choice)
                            }
                            onClose={() => setInlineCategoryRowId(null)}
                            placement="bottom"
                            align="right"
                          />
                        )}
                      </div>
                      {!isTransfer && (
                        <button
                          type="button"
                          title="Mark Transfer"
                          onClick={async () => {
                            try {
                              await bulkActionTransactions.mutateAsync({
                                action: "update",
                                ids: [item.id],
                                patch: {
                                  type: "transfer",
                                  category: "Transfer",
                                  subcategory: null,
                                },
                              });
                              toast.success("Marked as transfer");
                            } catch (err) {
                              toast.error(err.message || "Failed to mark transfer");
                            }
                          }}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-info-100 hover:bg-tint-hover cursor-pointer transition-colors"
                        >
                          <BiTransfer size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Details"
                        onClick={() => handleEdit(item)}
                        className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-tint-hover cursor-pointer transition-colors"
                      >
                        <BiEdit size={13} />
                      </button>
                    </div>

                    <span
                      className={`text-xs font-semibold tabular-nums shrink-0 ${amountClass}`}
                    >
                      {sign}
                      {cFormat(item.amount, { currency })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === "calendar" ? (
          <TransactionsCalendarView
            items={items}
            currency={currency}
            loading={loading}
            excludeTransfers={excludeTransfers}
            activeMonthDate={activeCalendarMonthDate}
            onChangeMonth={(y, m) => setPeriod(getPeriodKeyForMonth(y, m))}
            renderRowAvatar={renderRowAvatar}
            onSelectTransaction={handleEdit}
            onAddForDate={(dateKey) =>
              open(AddTransactionSidebar, { initialValues: { date: dateKey } })
            }
          />
        ) : (
        <div className="grow overflow-y-auto scrollbar-minimal">
          {/* Desktop Column Headers */}
          <div className="hidden md:grid grid-cols-12 items-center gap-3 px-3 py-2 text-[11px] font-medium text-ink-faint border-b border-line-subtle sticky top-0 z-20 bg-surface-elevated">
            <div className="col-span-5 pl-7">Transaction</div>
            <div className="col-span-3">Category</div>
            <div className="col-span-2">Account</div>
            <div className="col-span-2 text-right">Amount</div>
          </div>

          {Object.entries(groupedData).map(([dateKey, group]) => {
            const groupItems = group.items;
            const dayIncome = groupItems
              .filter((t) => t.type === "income")
              .reduce((s, t) => s + Number(t.amount || 0), 0);
            const dayExpense = groupItems
              .filter((t) => t.type === "expense")
              .reduce((s, t) => s + Number(t.amount || 0), 0);
            const dayTransfers = excludeTransfers
              ? 0
              : groupItems
                  .filter((t) => t.type === "transfer")
                  .reduce((s, t) => s + Number(t.amount || 0), 0);
            const dayOutflow = dayExpense + dayTransfers;
            const dayNet = dayIncome - dayOutflow;

            return (
            <div key={dateKey} className="flex flex-col pt-3 pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-[11px] border-b border-line-faint">
                <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                  <span className="font-medium text-ink-secondary">{group.label}</span>
                  <span className="text-ink-faint">·</span>
                  <span className="text-ink-faint">
                    {groupItems.length} {groupItems.length === 1 ? "item" : "items"}
                  </span>
                </div>

                {(dayIncome > 0 || dayOutflow > 0) && (
                  <div className="flex items-center gap-2 tabular-nums">
                    {dayIncome > 0 && (
                      <span className="text-green-100">
                        +{cFormat(dayIncome, { currency, decimals: 0 })}
                      </span>
                    )}
                    {dayOutflow > 0 && (
                      <span className="text-red-100">
                        -{cFormat(dayOutflow, { currency, decimals: 0 })}
                      </span>
                    )}
                    {dayIncome > 0 && dayOutflow > 0 && (
                      <span
                        className={`font-medium ${
                          dayNet > 0
                            ? "text-green-100"
                            : dayNet < 0
                            ? "text-ink-muted"
                            : "text-ink-faint"
                        }`}
                      >
                        ({dayNet > 0 ? "+" : dayNet < 0 ? "-" : ""}
                        {cFormat(Math.abs(dayNet), { currency, decimals: 0 })} net)
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col divide-y divide-line-faint">
                {groupItems.map((item) => {
                  const isIncome = item.type === "income";
                  const isTransfer = item.type === "transfer";
                  const isSelected = selectedIds.has(item.id);
                  const amountClass = isIncome
                    ? "text-green-100"
                    : isTransfer
                    ? "text-info-100/80"
                    : "text-ink-primary";
                  const sign = isIncome ? "+" : isTransfer ? "" : "-";
                  let title =
                    item.payee &&
                    item.payee !== "Unknown" &&
                    item.payee !== "Transfer"
                      ? item.payee
                      : item.note || "Transaction";
                  if (title.length > 48) title = `${title.substring(0, 48)}...`;
                  const shortWallet = item.wallet;

                  return (
                    <div
                      key={item.id}
                      className={`group grid grid-cols-12 items-center gap-3 w-full py-2.5 px-3 transition-colors cursor-pointer ${
                        isSelected ? "bg-tint-active" : "hover:bg-surface-hover/60"
                      }`}
                      onDoubleClick={() => handleEdit(item)}
                    >
                      {/* Col 1: Checkbox + Category Icon Avatar + Payee & Note */}
                      <div className="col-span-8 md:col-span-5 flex gap-2.5 items-center min-w-0">
                        <Checkbox
                          checked={isSelected}
                          onChange={() => handleToggleSelect(item.id)}
                          onClick={(e) => e.stopPropagation()}
                          size="sm"
                          ariaLabel="Select transaction"
                        />

                        {renderRowAvatar(item)}

                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="text-ink-primary font-medium text-[13px] truncate"
                              title={item.note}
                            >
                              {title}
                            </span>
                            {item.splits && item.splits.length > 0 && (
                              <span
                                className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] bg-tint text-ink-muted font-medium shrink-0"
                                title={item.splits
                                  .map(
                                    (s) =>
                                      `${s.category?.name || s.category}: ₹${s.amount}`
                                  )
                                  .join(", ")}
                              >
                                Split {item.splits.length}
                              </span>
                            )}
                            {item.is_reimbursable && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] bg-info-10 text-info-100 font-medium shrink-0">
                                Reimbursable
                              </span>
                            )}
                            {item.is_split && item.split_person && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] bg-tint text-ink-secondary font-medium shrink-0">
                                {item.split_person}
                              </span>
                            )}
                            {item.is_adjustment && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] bg-amber-10 text-amber-100 font-medium shrink-0">
                                Adjustment
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-ink-subtle truncate">
                            {item.note && item.note !== title ? (
                              <span className="truncate">{item.note}</span>
                            ) : (
                              <span className="md:hidden truncate">
                                {shortWallet} · {item.category}
                              </span>
                            )}
                            {item.tags && item.tags.length > 0 && (
                              <span className="hidden sm:inline-flex items-center gap-1 shrink-0">
                                {item.tags.map((t) => (
                                  <span
                                    key={t}
                                    className="px-1.5 py-0.2 rounded text-[10px] bg-surface border border-line-subtle text-ink-muted"
                                  >
                                    #{t}
                                  </span>
                                ))}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Col 2: Inline Clickable Category Pill */}
                      <div className="hidden md:flex col-span-3 items-center min-w-0 relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInlineCategoryRowId((prev) =>
                              prev === item.id ? null : item.id
                            );
                          }}
                          title="Click to recategorize"
                          className={`group/pill inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] max-w-full border transition-colors cursor-pointer ${
                            inlineCategoryRowId === item.id
                              ? "bg-tint-active border-line-strong text-ink-primary"
                              : item.category === "Uncategorized"
                              ? "bg-amber-10 border-amber-100/25 text-amber-100 font-medium hover:border-amber-100/45"
                              : isTransfer
                              ? "bg-info-10 border-info-100/20 text-info-100 hover:border-info-100/40"
                              : "bg-surface border-line-faint text-ink-secondary hover:border-line hover:bg-surface-hover"
                          }`}
                        >
                          <span className="truncate">
                            {isTransfer && item.to_wallet
                              ? "Transfer"
                              : item.category}
                            {!isTransfer && item.subcategory
                              ? ` › ${item.subcategory}`
                              : ""}
                          </span>
                          <BiChevronDown
                            size={12}
                            className="shrink-0 opacity-0 group-hover/pill:opacity-70 transition-opacity"
                          />
                        </button>

                        {inlineCategoryRowId === item.id && (
                          <CategoryQuickPicker
                            categories={categories}
                            currentCategory={item.category}
                            currentSubcategory={item.subcategory || ""}
                            onSelect={(choice) =>
                              handleInlineCategoryChange(item, choice)
                            }
                            onClose={() => setInlineCategoryRowId(null)}
                            placement="bottom"
                            align="left"
                          />
                        )}
                      </div>

                      {/* Col 3: Account */}
                      <div className="hidden md:flex col-span-2 items-center gap-2 min-w-0 text-xs text-ink-muted">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            /credit/i.test(item.wallet)
                              ? "bg-amber-100"
                              : "bg-green-100"
                          }`}
                        />
                        <span className="truncate">
                          {isTransfer && item.to_wallet
                            ? `${shortWallet} → ${item.to_wallet}`
                            : shortWallet}
                        </span>
                      </div>

                      {/* Col 4: Amount + Hover Actions */}
                      <div className="col-span-4 md:col-span-2 flex items-center justify-end gap-2 shrink-0">
                        <div className="hidden lg:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicate(item);
                            }}
                            className="p-1.5 text-ink-muted hover:text-ink-primary hover:bg-tint-hover rounded-lg transition-colors cursor-pointer"
                            title="Duplicate"
                          >
                            <BiCopy size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(item);
                            }}
                            className="p-1.5 text-ink-muted hover:text-ink-primary hover:bg-tint-hover rounded-lg transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <BiEdit size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(item);
                            }}
                            className="p-1.5 text-ink-muted hover:text-red-100 hover:bg-tint-hover rounded-lg transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <BiTrash size={13} />
                          </button>
                        </div>

                        <div className="flex flex-col items-end min-w-[78px]">
                          <span
                            className={`${amountClass} text-[13px] font-semibold whitespace-nowrap tabular-nums`}
                          >
                            {sign}
                            {cFormat(item.amount, { currency })}
                          </span>
                          {item.closing_balance !== null &&
                            item.closing_balance !== undefined && (
                              <span className="text-[10px] text-ink-faint tabular-nums">
                                Bal {cFormat(item.closing_balance, { currency })}
                              </span>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })}

          {items.length === 0 && !loading && (
            <div className="text-center py-10 text-ink-subtle text-sm">
              No transactions found.
            </div>
          )}

          {!compact && (
            <div className="py-5 text-center">
              {loading ? (
                <span className="text-ink-subtle text-sm">
                  Loading transactions...
                </span>
              ) : hasNextPage ? (
                <div
                  ref={observerTarget}
                  className="h-4 w-full flex justify-center items-center"
                >
                  <div className="w-1.5 h-1.5 bg-ink-faint rounded-full animate-bounce" />
                </div>
              ) : items.length > 0 ? (
                <span className="text-ink-faint text-xs">End of list</span>
              ) : null}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Sticky Floating Bulk-Action Bar */}
      <AnimatePresence>
        {!compact && selectedIds.size > 0 && (
          <motion.div
            ref={bulkBarRef}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] bg-surface-elevated border border-line-strong rounded-2xl px-3.5 py-2 shadow-dropdown-sm flex flex-wrap items-center justify-center gap-2 text-xs"
          >
            <div className="flex items-center gap-2 pr-2 border-r border-line-subtle">
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-cta text-cta-ink text-[11px] font-semibold tabular-nums">
                {selectedIds.size}
              </span>
              <span className="font-medium text-ink-primary whitespace-nowrap">
                selected
              </span>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-[11px] text-ink-subtle hover:text-ink-primary underline cursor-pointer whitespace-nowrap"
              >
                {selectedIds.size === items.length ? "None" : "All"}
              </button>
            </div>

            {/* Batch Recategorize */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setBulkMenuOpen((prev) =>
                    prev === "category" ? null : "category"
                  )
                }
                disabled={bulkActionTransactions.isPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover border border-line-subtle text-ink-primary cursor-pointer transition-colors whitespace-nowrap"
              >
                <BiTag size={13} />
                <span>Recategorize</span>
              </button>
              {bulkMenuOpen === "category" && (
                <CategoryQuickPicker
                  categories={categories}
                  onSelect={handleBulkCategoryChange}
                  onClose={() => setBulkMenuOpen(null)}
                  placement="top"
                  align="left"
                />
              )}
            </div>

            {/* Batch Mark as Transfer / Reimbursable / Settled */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setBulkMenuOpen((prev) => (prev === "mark" ? null : "mark"))
                }
                disabled={bulkActionTransactions.isPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover border border-line-subtle text-ink-primary cursor-pointer transition-colors whitespace-nowrap"
              >
                <BiTransfer size={13} />
                <span>Mark as</span>
                <BiChevronDown size={13} className="text-ink-subtle" />
              </button>
              {bulkMenuOpen === "mark" && (
                <div className="absolute bottom-[calc(100%+8px)] left-0 w-48 bg-surface-elevated border border-line rounded-xl shadow-dropdown-sm p-1 flex flex-col gap-0.5 z-50 animate-modal-in">
                  <button
                    type="button"
                    onClick={() => handleBulkMarkAs("transfer")}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-ink-body hover:bg-tint-hover hover:text-ink-primary text-left cursor-pointer"
                  >
                    <BiTransfer size={14} className="text-info-100" />
                    <span>Transfer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkMarkAs("reimbursable")}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-ink-body hover:bg-tint-hover hover:text-ink-primary text-left cursor-pointer"
                  >
                    <BiReceipt size={14} className="text-amber-100" />
                    <span>Reimbursable</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkMarkAs("settled")}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-ink-body hover:bg-tint-hover hover:text-ink-primary text-left cursor-pointer"
                  >
                    <BiCheckCircle size={14} className="text-green-100" />
                    <span>Settled</span>
                  </button>
                </div>
              )}
            </div>

            {/* Batch Link to Friend / Debt */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setBulkMenuOpen((prev) =>
                    prev === "friend" ? null : "friend"
                  )
                }
                disabled={bulkActionTransactions.isPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover border border-line-subtle text-ink-primary cursor-pointer transition-colors whitespace-nowrap"
              >
                <BiUserPlus size={14} />
                <span>Link Friend</span>
              </button>
              {bulkMenuOpen === "friend" && (
                <form
                  onSubmit={handleBulkLinkFriend}
                  className="absolute bottom-[calc(100%+8px)] right-0 sm:left-0 w-64 bg-surface-elevated border border-line rounded-xl shadow-dropdown-sm p-3 flex flex-col gap-2.5 z-50 animate-modal-in"
                >
                  <div className="text-xs font-medium text-ink-primary">
                    Link to friend or debt
                  </div>
                  <input
                    type="text"
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="Friend name (e.g., Alex)"
                    autoFocus
                    className="w-full bg-surface border border-line-subtle rounded-lg px-2.5 py-1.5 text-xs text-ink-primary placeholder:text-ink-placeholder focus:outline-none focus:border-line-focus"
                  />
                  {knownFriends.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {knownFriends.map((person) => (
                        <button
                          key={person}
                          type="button"
                          onClick={() => setFriendName(person)}
                          className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer transition-colors ${
                            friendName === person
                              ? "bg-tint-active border-line-strong text-ink-primary font-medium"
                              : "bg-surface border-line-subtle text-ink-muted hover:text-ink-primary"
                          }`}
                        >
                          {person}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-1 bg-surface border border-line-subtle p-0.5 rounded-lg text-[11px]">
                    {[
                      { key: "lent", label: "Lent" },
                      { key: "borrowed", label: "Borrowed" },
                      { key: "settlement", label: "Settled" },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setFriendSplitType(opt.key)}
                        className={`py-1 rounded-md cursor-pointer transition-colors ${
                          friendSplitType === opt.key
                            ? "bg-surface-elevated text-ink-primary font-medium"
                            : "text-ink-subtle hover:text-ink-primary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={!friendName.trim() || bulkActionTransactions.isPending}
                    className="ui-btn-primary py-1.5 text-xs cursor-pointer disabled:opacity-50"
                  >
                    Link {selectedIds.size} {selectedIds.size === 1 ? "item" : "items"}
                  </button>
                </form>
              )}
            </div>

            {/* Batch Delete */}
            <button
              type="button"
              onClick={() => {
                setBulkMenuOpen(null);
                setBulkDeleteModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-10 text-red-100 hover:bg-red-10/80 cursor-pointer transition-colors whitespace-nowrap"
            >
              <BiTrash size={13} />
              <span>Delete</span>
            </button>

            <button
              type="button"
              onClick={handleClearSelection}
              aria-label="Clear selection"
              title="Clear selection"
              className="p-1.5 rounded-lg text-ink-subtle hover:text-ink-primary hover:bg-tint-hover cursor-pointer transition-colors"
            >
              <BiX size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <ActionModal
        isOpen={Boolean(deleteTarget)}
        content={`Delete "${
          deleteTarget?.note || deleteTarget?.payee || "this transaction"
        }"?`}
        primaryBtnText="Delete"
        secBtnText="Cancel"
        primaryAction={confirmDelete}
        secAction={() => setDeleteTarget(null)}
      />

      <ActionModal
        isOpen={bulkDeleteModalOpen}
        content={`Are you sure you want to delete ${selectedIds.size} selected transactions?`}
        primaryBtnText={bulkDeleting ? "Deleting..." : "Delete All"}
        secBtnText="Cancel"
        primaryAction={confirmBulkDelete}
        secAction={() => setBulkDeleteModalOpen(false)}
      />
    </>
  );
}
