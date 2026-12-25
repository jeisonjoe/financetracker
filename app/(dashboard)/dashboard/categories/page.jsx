"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BiArrowBack,
  BiChevronDown,
  BiChevronRight,
  BiEdit,
  BiFilterAlt,
  BiGitMerge,
  BiPlus,
  BiReceipt,
  BiSearch,
  BiSliderAlt,
  BiTrash,
} from "react-icons/bi";
import { toast } from "sonner";
import AddCategoryPane from "@/app/(dashboard)/components/AddCategoryPane";
import { TransactionQuickViewPane } from "@/app/(dashboard)/components/AggregationTransactionsPane";
import ActionModal from "@/app/components/ActionModal";
import Modal from "@/app/components/Modal";
import Dropdown from "@/app/components/Dropdown";
import { SegmentedTabs, PageHeader } from "@/app/components/ui/WorkspacePrimitives";
import LoadingAnim from "@/app/components/LoadingAnim";
import RenderIcon from "@/app/components/RenderIcon";
import {
  isTransferCategoryName,
  resolveCategoryHex,
} from "@/app/utils/categoryVisuals";
import CashewCategoryBreakdown from "@/app/components/charts/CashewCategoryBreakdown";
import CategoryTrendLineChart from "@/app/components/charts/CategoryTrendLineChart";
import SpendingTrendLineChart from "@/app/components/charts/SpendingTrendLineChart";
import { useGlobalPeriod } from "@/app/store/PeriodStore";
import { getPeriodDateBounds } from "@/app/utils/dateBounds";
import { useAuth } from "@/app/contexts/AuthContext";
import {
  useAnalytics,
  useCategoriesQuery,
  useCategoryMutations,
  useTransactionsInfinite,
} from "@/app/hooks/useFinanceData";
import { useRhsSidebarStore } from "@/app/store/RhsSidebarStore";
import { cFormat } from "@/app/utils/currencyFormat";

const TYPE_FILTERS = [
  { key: "all", label: "All" },
  { key: "expense", label: "Expense" },
  { key: "income", label: "Income" },
  { key: "both", label: "Transfer / Both" },
];

const TYPE_LABELS = {
  expense: "Expense",
  income: "Income",
  both: "Transfer / Both",
};

export default function CategoriesPage() {
  const { user } = useAuth();
  const currency = user?.currency || "INR";
  const { open } = useRhsSidebarStore();

  const { period } = useGlobalPeriod();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [expandedParents, setExpandedParents] = useState(new Set());
  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [merging, setMerging] = useState(false);
  const [selectedCategoryName, setSelectedCategoryName] = useState(null);
  const [selectedSubcategoryName, setSelectedSubcategoryName] = useState(null);
  const [overviewGraphType, setOverviewGraphType] = useState("donut");
  const [includeTransfers, setIncludeTransfers] = useState(false);

  const { data: categories = [], isLoading } = useCategoriesQuery();
  const { data: analytics } = useAnalytics(period);
  const { deleteCategory, mergeCategory } = useCategoryMutations();

  const dateBounds = useMemo(() => getPeriodDateBounds(period), [period]);

  // Transactions feed for selected category
  const { data: catTxData, isLoading: catTxLoading } = useTransactionsInfinite({
    category: selectedCategoryName || "",
    startDate: dateBounds.startDate,
    endDate: dateBounds.endDate,
    pageSize: 50,
  });

  const selectedCategoryTransactions = useMemo(() => {
    if (!selectedCategoryName || !catTxData?.pages) return [];
    const all = catTxData.pages.flatMap((page) => page.items || []);
    if (!selectedSubcategoryName) return all;
    return all.filter((t) => {
      const sub = t.subcategory?.name || t.subcategory || t.transaction?.subcategory?.name;
      return sub && String(sub).toLowerCase() === String(selectedSubcategoryName).toLowerCase();
    });
  }, [catTxData, selectedCategoryName, selectedSubcategoryName]);

  const activeParentObj = useMemo(() => {
    if (!selectedCategoryName) return null;
    return categories.find((c) => c.name === selectedCategoryName && !c.parent_id && !c.parentId) || null;
  }, [categories, selectedCategoryName]);

  const activeBreakdownObj = useMemo(() => {
    if (!selectedCategoryName) return null;
    return analytics?.categoryBreakdown?.find((c) => c.name === selectedCategoryName) || null;
  }, [analytics?.categoryBreakdown, selectedCategoryName]);

  const handleMerge = async () => {
    if (!mergeSource || !mergeTarget) {
      toast.error("Please select both source and target categories");
      return;
    }
    if (mergeSource === mergeTarget) {
      toast.error("Source and target categories must be different");
      return;
    }
    setMerging(true);
    try {
      await mergeCategory.mutateAsync({
        sourceId: mergeSource,
        targetId: mergeTarget,
      });
      toast.success("Categories merged successfully");
      setMergeOpen(false);
      setMergeSource("");
      setMergeTarget("");
    } catch (err) {
      toast.error(err.message || "Failed to merge categories");
    } finally {
      setMerging(false);
    }
  };

  // Spend maps from analytics breakdown
  const spentByName = useMemo(
    () =>
      new Map(
        (analytics?.categoryBreakdown || []).map((item) => [item.name, item.spent])
      ),
    [analytics?.categoryBreakdown]
  );

  const breakdownByName = useMemo(
    () =>
      new Map(
        (analytics?.categoryBreakdown || []).map((item) => [item.name, item])
      ),
    [analytics?.categoryBreakdown]
  );

  const { subSpentMap, subCountMap } = useMemo(() => {
    const spent = new Map();
    const counts = new Map();
    for (const cat of analytics?.categoryBreakdown || []) {
      for (const sub of cat.subcategories || []) {
        const key = `${cat.name}:::${sub.name}`;
        spent.set(key, sub.spent || 0);
        counts.set(key, sub.count || 0);
      }
    }
    return { subSpentMap: spent, subCountMap: counts };
  }, [analytics?.categoryBreakdown]);

  // Group into parent categories and child subcategories
  const { parentCategories, subcategoriesByParentId } = useMemo(() => {
    const parents = [];
    const childrenMap = new Map();

    for (const cat of categories) {
      if (!cat.parent_id && !cat.parentId) {
        parents.push(cat);
      } else {
        const pId = String(cat.parent_id || cat.parentId);
        if (!childrenMap.has(pId)) {
          childrenMap.set(pId, []);
        }
        childrenMap.get(pId).push(cat);
      }
    }

    return {
      parentCategories: parents,
      subcategoriesByParentId: childrenMap,
    };
  }, [categories]);

  const typeCounts = useMemo(
    () => ({
      all: parentCategories.length,
      expense: parentCategories.filter((c) => c.type === "expense").length,
      income: parentCategories.filter((c) => c.type === "income").length,
      both: parentCategories.filter((c) => c.type === "both").length,
    }),
    [parentCategories]
  );

  const filteredParents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parentCategories.filter((parent) => {
      if (typeFilter !== "all" && parent.type !== typeFilter) return false;
      if (!q) return true;

      const parentMatch = parent.name.toLowerCase().includes(q);
      const subs = subcategoriesByParentId.get(String(parent.id)) || [];
      const subMatch = subs.some((s) => s.name.toLowerCase().includes(q));

      return parentMatch || subMatch;
    });
  }, [parentCategories, subcategoriesByParentId, search, typeFilter]);

  const breakdown = analytics?.categoryBreakdown || [];

  const hasTransferSlice = useMemo(
    () => breakdown.some((item) => isTransferCategoryName(item.name)),
    [breakdown]
  );

  const chartBreakdown = useMemo(() => {
    const filtered = includeTransfers
      ? breakdown
      : breakdown.filter((item) => !isTransferCategoryName(item.name));
    const total = filtered.reduce((sum, item) => sum + (Number(item.spent) || 0), 0);
    return filtered.map((item) => ({
      ...item,
      sharePercent: total > 0 ? Math.round(((Number(item.spent) || 0) / total) * 100) : 0,
    }));
  }, [breakdown, includeTransfers]);

  const toggleExpand = (parentId) => {
    setExpandedParents((prev) => {
      const next = new Set(prev);
      if (next.has(parentId)) next.delete(parentId);
      else next.add(parentId);
      return next;
    });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory.mutateAsync(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.name}"`);
    } catch (err) {
      toast.error(err.message || "Failed to delete category");
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-[60vh] flex justify-center items-center">
        <LoadingAnim />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      <PageHeader
        title="Categories"
        subtitle="Organize icons, spending types, and subcategories"
        actions={
          <>
            <Link
              href="/dashboard/budgets"
              className="ui-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <BiSliderAlt size={14} />
              <span>Monthly Budgets</span>
            </Link>
            <button
              type="button"
              onClick={() => setMergeOpen(true)}
              className="ui-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BiGitMerge size={14} />
              <span>Merge</span>
            </button>
            <button
              type="button"
              onClick={() => open(AddCategoryPane, { isSubcategory: false })}
              className="ui-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BiPlus size={15} />
              <span>New Category</span>
            </button>
          </>
        }
      />

      {/* Filter & Search Bar */}
      <section className="ui-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          layoutId="category-type-tabs"
          activeStyle="solid"
          value={typeFilter}
          onChange={setTypeFilter}
          tabs={TYPE_FILTERS.map((opt) => ({
            key: opt.key,
            label: opt.label,
            badge: typeCounts[opt.key],
          }))}
        />

        <div className="flex items-center gap-2 bg-surface border border-line-subtle rounded-xl px-3 py-1.5 grow sm:grow-0 sm:w-64">
          <BiSearch className="text-ink-subtle shrink-0" size={15} />
          <input
            type="text"
            placeholder="Search category or subcategory..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-xs text-ink-primary placeholder:text-ink-placeholder focus:outline-none w-full"
          />
        </div>
      </section>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Category Library Column */}
        <div className="lg:col-span-7 ui-card p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink-primary">
              Categories &amp; subcategories
            </h2>
            <span className="text-xs text-ink-subtle tabular-nums">
              {filteredParents.length} categories shown
            </span>
          </div>

          {filteredParents.length === 0 ? (
            <div className="py-12 text-center text-sm text-ink-subtle">
              No matching categories or subcategories found.
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {filteredParents.map((parent, idx) => {
                const subs = subcategoriesByParentId.get(String(parent.id)) || [];
                const spent = spentByName.get(parent.name) || 0;
                const catMeta = breakdownByName.get(parent.name);
                const hex = resolveCategoryHex(
                  catMeta?.color || parent.color || parent.icon?.color,
                  idx
                );
                const hasLimit = Number(parent.monthly_budget) > 0;
                const isExpanded = expandedParents.has(parent.id) || Boolean(search.trim());
                const isSelected = selectedCategoryName === parent.name;
                const fillPct = hasLimit
                  ? Math.min(100, Math.round((spent / Number(parent.monthly_budget)) * 100))
                  : catMeta?.sharePercent || 0;
                const txCount = catMeta?.count || 0;
                const isUnusedEmpty = subs.length === 0 && spent === 0 && txCount === 0;

                return (
                  <div
                    key={parent.id}
                    className={`group/card rounded-2xl bg-surface border transition-all overflow-hidden ${
                      isSelected
                        ? "border-line-strong ring-1 ring-line-subtle"
                        : "border-line-faint hover:border-line"
                    }`}
                  >
                    {/* Parent Header Row */}
                    <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                      <div
                        className="flex items-center gap-3 min-w-0 cursor-pointer group/title grow"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedCategoryName(null);
                            setSelectedSubcategoryName(null);
                          } else {
                            setSelectedCategoryName(parent.name);
                            setSelectedSubcategoryName(null);
                          }
                        }}
                      >
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 group-hover/title:scale-105"
                          style={{
                            backgroundColor: `${hex}1f`,
                            color: hex,
                          }}
                        >
                          <RenderIcon
                            icon={parent.icon}
                            name={parent.name}
                            props={{ className: "text-lg" }}
                          />
                        </div>

                        <div className="flex flex-col gap-1 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm sm:text-base font-medium text-ink-primary truncate group-hover/title:text-ink-secondary">
                                {parent.name}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-tint text-[10px] text-ink-subtle shrink-0">
                                {TYPE_LABELS[parent.type] || parent.type}
                              </span>
                            </div>
                            {spent > 0 && (
                              <span className="text-xs sm:text-sm font-semibold text-ink-primary tabular-nums shrink-0">
                                {cFormat(spent, { currency })}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-subtle">
                            <span>
                              {subs.length} {subs.length === 1 ? "subcategory" : "subcategories"}
                            </span>
                            {txCount > 0 && (
                              <>
                                <span>·</span>
                                <span className="tabular-nums">
                                  {txCount} {txCount === 1 ? "tx" : "txns"}
                                </span>
                              </>
                            )}
                            {isUnusedEmpty && (
                              <>
                                <span>·</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMergeSource(String(parent.id));
                                    setMergeOpen(true);
                                  }}
                                  className="px-2 py-0.5 rounded-full text-[10px] bg-tint text-ink-faint hover:text-ink-primary hover:bg-tint-hover cursor-pointer transition-colors"
                                  title="No subcategories or recent spend — merge or remove"
                                >
                                  Empty · Merge or Remove
                                </button>
                              </>
                            )}
                            {hasLimit && (
                              <>
                                <span>·</span>
                                <span className="tabular-nums">
                                  Cap {cFormat(parent.monthly_budget, { currency })}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                                    spent > Number(parent.monthly_budget)
                                      ? "bg-red-10 text-red-100"
                                      : Math.round((spent / Number(parent.monthly_budget)) * 100) >
                                        Math.round((new Date().getDate() / 30) * 100) + 15
                                      ? "bg-amber-10 text-amber-100"
                                      : "bg-green-10 text-green-100"
                                  }`}
                                >
                                  {spent > Number(parent.monthly_budget)
                                    ? "Exhausted"
                                    : Math.round((spent / Number(parent.monthly_budget)) * 100) >
                                      Math.round((new Date().getDate() / 30) * 100) + 15
                                    ? `Fast Pace (${Math.round((spent / Number(parent.monthly_budget)) * 100)}%)`
                                    : "On Track"}
                                </span>
                              </>
                            )}
                          </div>

                          {(spent > 0 || hasLimit) && (
                            <div className="w-full h-1 rounded-full bg-tint overflow-hidden mt-0.5">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.max(2, Math.min(100, fillPct))}%`,
                                  backgroundColor:
                                    hasLimit && spent > Number(parent.monthly_budget)
                                      ? "#ef4444"
                                      : hex,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Row Actions */}
                      <div className="flex items-center gap-1.5 shrink-0 pl-1">
                        <button
                          type="button"
                          onClick={() =>
                            open(AddCategoryPane, {
                              defaultParentId: parent.id,
                              isSubcategory: true,
                            })
                          }
                          className="p-2 text-ink-muted hover:text-ink-primary hover:bg-tint-hover rounded-full transition-colors cursor-pointer opacity-80 group-hover/card:opacity-100"
                          title={`Add subcategory under ${parent.name}`}
                        >
                          <BiPlus size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => open(AddCategoryPane, { category: parent })}
                          className="p-2 text-ink-muted hover:text-ink-primary hover:bg-tint-hover rounded-full transition-colors cursor-pointer opacity-80 group-hover/card:opacity-100"
                          title={`Edit ${parent.name}`}
                        >
                          <BiEdit size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(parent)}
                          className="p-2 text-red-100/60 hover:text-red-100 hover:bg-red-10 rounded-full transition-colors cursor-pointer opacity-40 group-hover/card:opacity-100"
                          title={`Delete ${parent.name}`}
                        >
                          <BiTrash size={16} />
                        </button>
                        {subs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(parent.id)}
                            className="p-2 text-ink-muted hover:text-ink-primary hover:bg-tint-hover rounded-full transition-colors cursor-pointer"
                            title={isExpanded ? "Collapse subcategories" : "Expand subcategories"}
                          >
                            <BiChevronDown
                              size={18}
                              className={`transition-transform duration-200 ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Subcategories Nested List */}
                    {subs.length > 0 && isExpanded && (
                      <div className="px-4 pb-3.5 pt-1 border-t border-line-faint bg-surface-elevated/30">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                          {subs.map((sub) => {
                            const subKey = `${parent.name}:::${sub.name}`;
                            const subSpent = subSpentMap.get(subKey) || 0;
                            const subCount = subCountMap.get(subKey) || 0;
                            const subBudget = Number(sub.monthly_budget) || 0;
                            const isSubSelected =
                              isSelected && selectedSubcategoryName === sub.name;

                            return (
                              <div
                                key={sub.id}
                                className={`group/sub flex items-center justify-between gap-2 p-2.5 bg-surface border rounded-xl transition-colors ${
                                  isSubSelected
                                    ? "border-ink-secondary/50 ring-1 ring-ink-secondary/25 bg-surface-elevated/60"
                                    : "border-line-subtle hover:border-line"
                                }`}
                              >
                                <div
                                  className="flex items-center gap-2 min-w-0 cursor-pointer grow"
                                  onClick={() => {
                                    setSelectedCategoryName(parent.name);
                                    setSelectedSubcategoryName(
                                      isSubSelected ? null : sub.name
                                    );
                                  }}
                                >
                                  <span className="text-ink-muted text-xs shrink-0">↳</span>
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-xs font-medium text-ink-primary truncate">
                                      {sub.name}
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted tabular-nums">
                                      <span>
                                        {subCount} {subCount === 1 ? "tx" : "txns"}
                                      </span>
                                      <span>·</span>
                                      <span className={subSpent > 0 ? "text-ink-body" : "text-ink-faint"}>
                                        {cFormat(subSpent, { currency, decimals: 0 })}
                                      </span>
                                      {subBudget > 0 && (
                                        <>
                                          <span>·</span>
                                          <span>
                                            Cap {cFormat(subBudget, { currency, decimals: 0 })}
                                          </span>
                                          <span
                                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${
                                              subSpent > subBudget
                                                ? "bg-red-10 text-red-100"
                                                : Math.round((subSpent / subBudget) * 100) >
                                                  Math.round((new Date().getDate() / 30) * 100) + 15
                                                ? "bg-amber-10 text-amber-100"
                                                : "bg-green-10 text-green-100"
                                            }`}
                                          >
                                            {subSpent > subBudget
                                              ? "Exceeded"
                                              : `${Math.round((subSpent / subBudget) * 100)}%`}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0 opacity-75 group-hover/sub:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      open(AddCategoryPane, {
                                        category: sub,
                                        isSubcategory: true,
                                      })
                                    }
                                    className="p-1.5 text-ink-muted hover:text-ink-primary hover:bg-tint-hover rounded-full transition-colors cursor-pointer"
                                    title={`Edit ${sub.name}`}
                                  >
                                    <BiEdit size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(sub)}
                                    className="p-1.5 text-red-100/60 hover:text-red-100 hover:bg-red-10 rounded-full transition-colors cursor-pointer"
                                    title={`Delete ${sub.name}`}
                                  >
                                    <BiTrash size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Master-Detail (Category Transactions Inspector OR Spending Share) */}
        <div className="lg:col-span-5 bg-surface-elevated/50 rounded-2xl border border-line-subtle p-5 flex flex-col gap-4 lg:sticky lg:top-6 self-start max-h-[calc(100vh-3rem)] overflow-y-auto scrollbar-minimal">
          {selectedCategoryName ? (
            /* Selected Category Inspector */
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-line-faint">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor:
                        activeParentObj?.color || activeParentObj?.icon?.color
                          ? `${activeParentObj.color || activeParentObj.icon?.color}15`
                          : "var(--tint)",
                      borderColor:
                        activeParentObj?.color || activeParentObj?.icon?.color
                          ? `${activeParentObj.color || activeParentObj.icon?.color}40`
                          : "transparent",
                      color:
                        activeParentObj?.color ||
                        activeParentObj?.icon?.color ||
                        "var(--ink-secondary)",
                    }}
                  >
                    <RenderIcon
                      icon={activeParentObj?.icon}
                      name={activeParentObj?.name || selectedCategoryName}
                      props={{ className: "text-lg" }}
                    />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-base font-medium text-ink-primary truncate">
                      {selectedCategoryName}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {selectedSubcategoryName
                        ? `Filtered: ${selectedSubcategoryName}`
                        : "Contributing Transactions"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryName(null);
                    setSelectedSubcategoryName(null);
                  }}
                  className="px-3 py-1.5 text-xs text-ink-secondary hover:text-ink-primary hover:bg-surface-hover rounded-full border border-line-subtle transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 font-medium"
                >
                  <BiArrowBack size={14} />
                  <span>Overview</span>
                </button>
              </div>

              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-surface border border-line-faint">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-ink-muted">Period Spend</span>
                  <span className="text-base font-medium text-ink-primary tabular-nums">
                    {cFormat(
                      activeBreakdownObj?.spent || spentByName.get(selectedCategoryName) || 0,
                      { currency }
                    )}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-ink-muted">Monthly Budget</span>
                  <span className="text-base font-medium text-ink-primary tabular-nums">
                    {Number(activeParentObj?.monthly_budget) > 0
                      ? cFormat(activeParentObj.monthly_budget, { currency })
                      : "No limit set"}
                  </span>
                </div>
              </div>

              {/* Subcategory Filter Pills */}
              {(subcategoriesByParentId.get(String(activeParentObj?.id)) || []).length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSubcategoryName(null)}
                    className={`px-3 py-1 rounded-full text-xs cursor-pointer transition-colors ${
                      !selectedSubcategoryName
                        ? "bg-tint-active text-ink-primary border border-line-strong font-medium"
                        : "text-ink-secondary hover:text-ink-primary bg-surface hover:bg-surface-hover border border-line-subtle hover:border-line"
                    }`}
                  >
                    All
                  </button>
                  {(subcategoriesByParentId.get(String(activeParentObj?.id)) || []).map((sub) => {
                    const isSubActive = selectedSubcategoryName === sub.name;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() =>
                          setSelectedSubcategoryName(isSubActive ? null : sub.name)
                        }
                        className={`px-3 py-1 rounded-full text-xs cursor-pointer transition-colors ${
                          isSubActive
                            ? "bg-tint-active text-ink-primary border border-line-strong font-medium"
                            : "text-ink-secondary hover:text-ink-primary bg-surface hover:bg-surface-hover border border-line-subtle hover:border-line"
                        }`}
                      >
                        {sub.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Category-Specific Spending Trend Line Graph */}
              {selectedCategoryTransactions.length > 0 && (
                <CategoryTrendLineChart
                  transactions={selectedCategoryTransactions}
                  currency={currency}
                  categoryName={selectedCategoryName}
                  budget={activeParentObj?.monthly_budget}
                  height={130}
                />
              )}

              {/* Contributing Transactions List */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-secondary">Transactions ({selectedCategoryTransactions.length})</span>
                  <span className="text-ink-muted">Click any item to view</span>
                </div>

                {catTxLoading ? (
                  <div className="py-12 flex justify-center">
                    <LoadingAnim />
                  </div>
                ) : selectedCategoryTransactions.length === 0 ? (
                  <div className="py-8 text-center flex flex-col gap-1 rounded-xl bg-surface border border-line-faint p-4">
                    <span className="text-xs text-ink-muted">No transactions found for this selection</span>
                    <span className="text-xs text-ink-subtle">
                      Transactions in this category will appear here.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-[440px] overflow-y-auto scrollbar-minimal pr-1">
                    {selectedCategoryTransactions.map((tx) => {
                      const subName = tx.subcategory?.name || tx.subcategory || "";
                      const txDate = tx.created_at || tx.date;
                      const formattedDate = txDate
                        ? new Date(txDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })
                        : "";
                      const isExpense = tx.type === "expense";

                      return (
                        <div
                          key={tx.id}
                          onClick={() => open(TransactionQuickViewPane, { transaction: tx })}
                          className="group flex items-center justify-between gap-3 p-3 rounded-xl bg-surface border border-line-faint hover:border-line hover:bg-surface-elevated/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs sm:text-sm font-medium text-ink-primary truncate">
                                {tx.payee || tx.description || tx.category?.name || "Transaction"}
                              </span>
                              <div className="flex items-center gap-1.5 text-xs text-ink-muted mt-0.5">
                                {formattedDate && <span>{formattedDate}</span>}
                                {subName && (
                                  <span className="text-ink-secondary">· {subName}</span>
                                )}
                                {tx.wallet?.name && (
                                  <span className="text-ink-subtle">· {tx.wallet.name}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-xs sm:text-sm font-medium tabular-nums ${
                                isExpense ? "text-ink-primary" : "text-green-100"
                              }`}
                            >
                              {isExpense ? "-" : "+"}
                              {cFormat(tx.amount, { currency })}
                            </span>
                            <BiChevronRight
                              size={15}
                              className="text-ink-subtle group-hover:text-ink-secondary transition-colors"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-line-faint flex items-center justify-between">
                <Link
                  href={`/dashboard/transactions?category=${encodeURIComponent(selectedCategoryName)}`}
                  className="text-xs text-ink-subtle hover:text-ink-primary transition-colors inline-flex items-center gap-1"
                >
                  <span>Open in Transactions Tab</span>
                  <BiChevronRight size={14} />
                </Link>
              </div>
            </div>
          ) : (
            /* Default: Spending Share & Category Breakdown */
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col">
                  <h2 className="text-base font-normal text-ink-secondary">
                    {overviewGraphType === "donut" ? "Spending Share" : "Daily Spend Progression"}
                  </h2>
                  <span className="text-[11px] text-ink-subtle">
                    {overviewGraphType === "donut"
                      ? "Click a category slice to drill down"
                      : "Cumulative expense curve over selected period"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasTransferSlice && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={includeTransfers}
                      onClick={() => setIncludeTransfers((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-full text-[11px] border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        includeTransfers
                          ? "bg-tint-active border-line-strong text-ink-primary font-medium"
                          : "bg-surface border-line-subtle text-ink-subtle hover:text-ink-primary"
                      }`}
                    >
                      <span>Include Transfers</span>
                    </button>
                  )}

                  <div className="flex items-center gap-1 bg-surface p-0.5 rounded-full border border-line-subtle text-xs">
                    <button
                      type="button"
                      onClick={() => setOverviewGraphType("donut")}
                      className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                        overviewGraphType === "donut"
                          ? "bg-tint-active text-ink-primary font-medium"
                          : "text-ink-muted hover:text-ink-secondary"
                      }`}
                    >
                      Share
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverviewGraphType("line")}
                      className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                        overviewGraphType === "line"
                          ? "bg-tint-active text-ink-primary font-medium"
                          : "text-ink-muted hover:text-ink-secondary"
                      }`}
                    >
                      Trend Line
                    </button>
                  </div>
                </div>
              </div>

              {chartBreakdown.length === 0 ? (
                <div className="py-6 text-center flex flex-col gap-1">
                  <span className="text-sm text-ink-subtle">
                    No spending recorded in this period
                  </span>
                  <span className="text-xs text-ink-faint">
                    {hasTransferSlice && !includeTransfers
                      ? "Only transfers were found. Toggle Include Transfers to view them."
                      : "Category shares will appear as you record expenses."}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {overviewGraphType === "donut" ? (
                    <CashewCategoryBreakdown
                      categories={chartBreakdown}
                      currency={currency}
                      chartHeight={270}
                      pace={analytics?.pace || null}
                      showSubcategories={true}
                      onSelectCategory={(name) => setSelectedCategoryName(name)}
                      onSelectSubcategory={(catName, subName) => {
                        setSelectedCategoryName(catName);
                        setSelectedSubcategoryName(subName);
                      }}
                    />
                  ) : (
                    <>
                      <div className="pb-2 border-b border-line-faint">
                        <SpendingTrendLineChart
                          dailyTrend={analytics?.dailyTrend || []}
                          currency={currency}
                          height={220}
                        />
                      </div>
                      <CashewCategoryBreakdown
                        categories={chartBreakdown}
                        currency={currency}
                        showChart={false}
                        pace={analytics?.pace || null}
                        showSubcategories={true}
                        onSelectCategory={(name) => setSelectedCategoryName(name)}
                        onSelectSubcategory={(catName, subName) => {
                          setSelectedCategoryName(catName);
                          setSelectedSubcategoryName(subName);
                        }}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ActionModal
        isOpen={Boolean(deleteTarget)}
        content={
          deleteTarget?.parent_id || deleteTarget?.parentId
            ? `Delete subcategory "${deleteTarget?.name}"?`
            : `Delete category "${deleteTarget?.name}"? Any subcategories under it will also be deleted.`
        }
        primaryBtnText="Delete"
        secBtnText="Cancel"
        primaryAction={confirmDelete}
        secAction={() => setDeleteTarget(null)}
      />

      {/* Merge Categories Modal */}
      <Modal
        isOpen={mergeOpen}
        onClose={() => setMergeOpen(false)}
        title="Merge Categories"
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs text-ink-subtle">
            Select a source category to merge into a target category. All past transactions and child subcategories from the source will be safely reassigned to the target category, and the source category will be removed.
          </p>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-normal text-ink-subtle pl-1">
              Source Category (to be deleted)
            </label>
            <Dropdown
              options={parentCategories.map((p) => ({
                key: String(p.id),
                name: p.name,
              }))}
              value={
                parentCategories.find((p) => String(p.id) === String(mergeSource))
                  ? {
                      key: String(mergeSource),
                      name: parentCategories.find((p) => String(p.id) === String(mergeSource))?.name,
                    }
                  : { key: "", name: "Select source category" }
              }
              onChange={(opt) => setMergeSource(opt.key)}
              placeholder="Select source"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-normal text-ink-subtle pl-1">
              Target Category (to keep)
            </label>
            <Dropdown
              options={parentCategories
                .filter((p) => String(p.id) !== String(mergeSource))
                .map((p) => ({
                  key: String(p.id),
                  name: p.name,
                }))}
              value={
                parentCategories.find((p) => String(p.id) === String(mergeTarget))
                  ? {
                      key: String(mergeTarget),
                      name: parentCategories.find((p) => String(p.id) === String(mergeTarget))?.name,
                    }
                  : { key: "", name: "Select target category" }
              }
              onChange={(opt) => setMergeTarget(opt.key)}
              placeholder="Select target"
            />
          </div>

          <div className="flex gap-2.5 pt-3 border-t border-line-subtle">
            <button
              type="button"
              onClick={() => setMergeOpen(false)}
              className="flex-1 py-2.5 rounded-full bg-surface-elevated text-xs font-normal text-ink-body hover:bg-surface-hover transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleMerge}
              disabled={merging || !mergeSource || !mergeTarget}
              className="flex-1 py-2.5 rounded-full bg-cta text-cta-ink text-xs font-medium hover:bg-cta-hover transition-colors cursor-pointer disabled:opacity-50"
            >
              {merging ? "Merging..." : "Confirm Merge"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
