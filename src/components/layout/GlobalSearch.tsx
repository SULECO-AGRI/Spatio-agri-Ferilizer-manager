import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { useDebounce } from "@/hooks/useDebounce";
import { useGetServiceRequestsQuery } from "@/features/requests/api/requestApi";
import { useGetPilotsQuery } from "@/features/pilots/api/pilotApi";
import { useGetFarmersQuery } from "@/features/farmers/api/farmerApi";
import { useGetFieldsQuery } from "@/features/fields/api/fieldApi";
import type { TabId } from "@/types";

interface Hit {
  tab: TabId;
  id: number;
  title: string;
  detail: string;
}

/** Finds requests, pilots, farmers and fields from anywhere. Shortcut: Ctrl+K or /. */
export function GlobalSearch({ onOpen }: { onOpen: (tab: TabId, id: number) => void }) {
  const { dict } = useLanguage();
  const t = useText();
  const [text, setText] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const typed = text.trim();
  const search = useDebounce(typed, 250);
  const skip = { skip: search.length < 2 };
  // The server matches one name field at a time, so "Nimal Perera" finds nothing there.
  // Ask for the longest word and check the other words here.
  const words = search.toLowerCase().split(/\s+/);
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");
  const params = { search: longest, limit: words.length > 1 ? 50 : 4 };
  const requests = useGetServiceRequestsQuery(params, skip);
  const pilots = useGetPilotsQuery(params, skip);
  const farmers = useGetFarmersQuery(params, skip);
  const fields = useGetFieldsQuery(params, skip);
  const sources = [requests, pilots, farmers, fields];
  const isSearching = typed !== search || sources.some((s) => s.isFetching);
  const hasFailed = sources.some((s) => s.isError);

  const hits = useMemo<Hit[]>(() => {
    if (search.length < 2) return [];
    const searchWords = search.toLowerCase().split(/\s+/);
    const pick = (list: Hit[]) =>
      searchWords.length === 1
        ? list
        : list
            .filter((hit) => {
              const all = `${hit.title} ${hit.detail}`.toLowerCase();
              return searchWords.every((word) => all.includes(word));
            })
            .slice(0, 4);
    return [
      ...pick(
        (requests.currentData?.requests ?? []).map((r) => ({
          tab: "requests" as const,
          id: r.requestId,
          title: r.requestCode,
          detail: [r.farmer?.fullName, r.field?.fieldName].filter(Boolean).join(", "),
        })),
      ),
      ...pick(
        (pilots.currentData?.pilots ?? []).map((p) => ({
          tab: "pilots" as const,
          id: p.userId,
          title: p.fullName,
          detail: p.licenceNumber || p.mobile,
        })),
      ),
      ...pick(
        (farmers.currentData?.farmers ?? []).map((f) => ({
          tab: "farmers" as const,
          id: f.userId,
          title: f.fullName,
          detail: f.mobile,
        })),
      ),
      ...pick(
        (fields.currentData?.fields ?? []).map((f) => ({
          tab: "fields" as const,
          id: f.id,
          title: f.field_name || f.fieldName || "",
          detail: [f.crop_type || f.cropType, f.district].filter(Boolean).join(", "),
        })),
      ),
    ];
  }, [search, requests.currentData, pilots.currentData, farmers.currentData, fields.currentData]);

  useEffect(() => setCursor(0), [hits]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTyping = /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      const wantsSearch =
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !isTyping);
      if (!wantsSearch || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, []);

  const choose = (hit?: Hit) => {
    if (!hit) return;
    onOpen(hit.tab, hit.id);
    setText("");
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const showPanel = isOpen && typed.length >= 2;

  return (
    <div ref={boxRef} className="relative flex-1 max-w-md">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls="global-search-results"
        aria-activedescendant={showPanel && hits[cursor] ? `search-hit-${cursor}` : undefined}
        aria-label={dict.admin.topbar.searchPlaceholder}
        value={text}
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setIsOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            if (hits.length) setCursor((c) => (c + step + hits.length) % hits.length);
          } else if (e.key === "Enter" && !isSearching) choose(hits[cursor]);
          else if (e.key === "Escape") {
            setIsOpen(false);
            inputRef.current?.blur();
          }
        }}
        placeholder={dict.admin.topbar.searchPlaceholder}
        className="control w-full !pl-10 !rounded-full"
      />
      {showPanel && (
        <div
          id="global-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-full mt-2 floating p-2 max-h-[70vh] animate-in fade-in slide-in-from-top-1 duration-200 overflow-y-auto"
        >
          {hits.map((hit, i) => (
            <div key={`${hit.tab}-${hit.id}`}>
              {hits[i - 1]?.tab !== hit.tab && (
                <div className="px-3 pt-2 pb-1 text-xs text-slate-500">
                  {dict.admin.tabs[hit.tab]}
                </div>
              )}
              <button
                type="button"
                id={`search-hit-${i}`}
                role="option"
                aria-selected={i === cursor}
                tabIndex={-1}
                onMouseEnter={() => setCursor(i)}
                onClick={() => choose(hit)}
                className={`w-full flex items-baseline gap-3 px-3 py-2 rounded-[10px] text-left text-sm transition-colors ${
                  i === cursor ? "bg-slate-100" : ""
                }`}
              >
                <span className="text-slate-900 shrink-0">{hit.title}</span>
                <span className="text-slate-500 text-[13px] truncate">{hit.detail}</span>
              </button>
            </div>
          ))}
          {hits.length === 0 && (
            <p className="px-3 py-2 text-sm text-slate-500" role="status">
              {isSearching
                ? t("Searching…", "සොයමින්…")
                : hasFailed
                  ? t("Search is not available right now", "දැන් සෙවිය නොහැක")
                  : t(`Nothing matches “${typed}”`, `“${typed}” සඳහා ප්‍රතිඵල නැත`)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
