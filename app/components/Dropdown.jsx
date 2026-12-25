"use client";

import { useEffect, useRef, useState } from "react";
import { BiChevronDown } from "react-icons/bi";

export default function Dropdown({
  options = [],
  value = {},
  onChange,
  placeholder = "Select",
  classname = "",
  triggerClass = "",
  menuClass = "",
  icon = null,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const selectedOption =
    typeof value === "string"
      ? options.find((opt) => opt.key === value || opt.name === value) ||
        (value ? { key: value, name: value } : null)
      : value?.name
      ? value
      : options.find((opt) => opt.key === value?.key) || null;

  function handleSelect(option) {
    setOpen(false);
    if (onChange) onChange(option);
  }

  return (
    <div ref={ref} className={`relative w-full ${classname}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        className={
          triggerClass ||
          `${
            open ? "bg-surface-hover border-line-strong" : "bg-surface-elevated border-line-subtle"
          } w-full py-2.5 px-4 gap-2 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-200 hover:bg-surface-hover`
        }
        onClick={() => setOpen((pre) => !pre)}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          {icon && <div className="flex-shrink-0 flex items-center">{icon}</div>}
          <span
            className={`truncate ${
              triggerClass ? "" : "text-sm"
            } ${
              selectedOption?.name ? "text-ink-primary font-medium" : "text-ink-subtle"
            }`}
          >
            {selectedOption?.name || placeholder}
          </span>
        </div>
        <BiChevronDown
          size={triggerClass ? 15 : 18}
          className={`text-ink-subtle flex-shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-ink-body" : ""
          }`}
        />
      </button>

      {open && options && (
        <div
          className={`absolute p-1 bg-surface-elevated border border-line min-w-full w-max max-w-[280px] left-0 top-[calc(100%+6px)] flex flex-col gap-0.5 rounded-xl shadow-dropdown-sm z-50 max-h-64 overflow-y-auto scrollbar-minimal animate-modal-in ${menuClass}`}
        >
          {options.map((item, i) => {
            const isSelected =
              selectedOption &&
              item.key === selectedOption.key &&
              item.name === selectedOption.name;
            return (
              <button
                type="button"
                key={(item.key ?? item.name) + i}
                onClick={() => handleSelect(item)}
                className={`w-full shrink-0 ${
                  isSelected
                    ? "bg-tint-active text-ink-primary font-medium"
                    : item.isSub
                    ? "text-ink-subtle"
                    : "text-ink-secondary font-medium"
                } ${
                  item.isSub ? "pl-5 pr-2.5" : "px-2.5"
                } text-left text-xs py-1.5 rounded-lg transition-colors hover:bg-tint-subtle hover:text-ink-primary cursor-pointer whitespace-nowrap truncate`}
                title={item.name}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
