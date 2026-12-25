"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BiCheck, BiSearch } from "react-icons/bi";
import RenderIcon from "@/app/components/RenderIcon";
import { resolveCategoryHex } from "@/app/utils/categoryVisuals";

/**
 * Reusable compact category & subcategory picker popover.
 * Used for inline row recategorization and the floating bulk-action bar.
 */
export default function CategoryQuickPicker({
  categories = [],
  currentCategory = "",
  currentSubcategory = "",
  onSelect,
  onClose,
  placement = "bottom", // "bottom" | "top"
  align = "left", // "left" | "right"
  className = "",
}) {
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onClose?.();
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const parents = categories.filter((c) => !c.parent_id && !c.parentId);
    const childrenMap = new Map();
    for (const c of categories) {
      const pId = c.parent_id || c.parentId;
      if (!pId) continue;
      const key = String(pId);
      if (!childrenMap.has(key)) childrenMap.set(key, []);
      childrenMap.get(key).push(c);
    }

    return parents
      .map((parent, idx) => {
        const subs = childrenMap.get(String(parent.id)) || [];
        const hex = resolveCategoryHex(parent.color || parent.icon?.color, idx);
        if (!q) return { parent, subs, hex };
        const parentMatches = parent.name.toLowerCase().includes(q);
        const matchingSubs = subs.filter((s) => s.name.toLowerCase().includes(q));
        if (!parentMatches && matchingSubs.length === 0) return null;
        return {
          parent,
          subs: parentMatches ? subs : matchingSubs,
          hex,
        };
      })
      .filter(Boolean);
  }, [categories, query]);

  const posClass =
    placement === "top" ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+6px)]";
  const alignClass = align === "right" ? "right-0" : "left-0";

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className={`absolute ${posClass} ${alignClass} w-60 bg-surface-elevated border border-line rounded-xl shadow-dropdown-sm z-50 p-1.5 flex flex-col gap-1 animate-modal-in ${className}`}
    >
      <div className="flex items-center gap-1.5 bg-surface border border-line-subtle rounded-lg px-2 py-1.5">
        <BiSearch size={13} className="text-ink-subtle shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search category..."
          className="bg-transparent text-xs text-ink-primary placeholder:text-ink-placeholder focus:outline-none w-full"
        />
      </div>

      <div className="max-h-56 overflow-y-auto scrollbar-minimal flex flex-col gap-0.5 pr-0.5">
        {groups.length === 0 ? (
          <div className="px-2.5 py-4 text-center text-[11px] text-ink-subtle">
            No matching categories
          </div>
        ) : (
          groups.map(({ parent, subs, hex }) => {
            const isParentActive =
              currentCategory === parent.name && !currentSubcategory;
            return (
              <div key={parent.id || parent.name} className="flex flex-col">
                <button
                  type="button"
                  onClick={() =>
                    onSelect?.({ category: parent.name, subcategory: null })
                  }
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    isParentActive
                      ? "bg-tint-active text-ink-primary font-medium"
                      : "text-ink-body hover:bg-tint-hover hover:text-ink-primary"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${hex}1f`,
                        color: hex,
                      }}
                    >
                      <RenderIcon
                        icon={parent.icon}
                        name={parent.name}
                        props={{ className: "text-[11px]" }}
                      />
                    </span>
                    <span className="truncate">{parent.name}</span>
                  </div>
                  {isParentActive && (
                    <BiCheck size={14} className="text-ink-primary shrink-0" />
                  )}
                </button>

                {subs.map((sub) => {
                  const isSubActive =
                    currentCategory === parent.name &&
                    currentSubcategory === sub.name;
                  return (
                    <button
                      type="button"
                      key={sub.id || `${parent.name}-${sub.name}`}
                      onClick={() =>
                        onSelect?.({
                          category: parent.name,
                          subcategory: sub.name,
                        })
                      }
                      className={`flex items-center justify-between gap-2 pl-8 pr-2 py-1 rounded-lg text-left text-[11px] transition-colors cursor-pointer ${
                        isSubActive
                          ? "bg-tint-active text-ink-primary font-medium"
                          : "text-ink-muted hover:bg-tint-hover hover:text-ink-primary"
                      }`}
                    >
                      <span className="truncate">↳ {sub.name}</span>
                      {isSubActive && (
                        <BiCheck
                          size={13}
                          className="text-ink-primary shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
