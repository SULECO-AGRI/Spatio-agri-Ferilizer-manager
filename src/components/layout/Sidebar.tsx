import { memo, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { SlidingPill } from "@/components/common/SlidingPill";
import { useLanguage } from "@/context/LanguageContext";
import { useGetServiceRequestsQuery } from "@/features/requests/api/requestApi";
import type { TabId } from "@/types";

export type { TabId };

export interface SidebarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  isOpen: boolean;
  onClose: () => void;
}

const menuGroups: TabId[][] = [
  ["dashboard", "requests"],
  ["pilots", "farmers", "fields"],
  ["reports", "payments"],
  ["settings", "profile"],
];

export const Sidebar = memo(function Sidebar({
  activeTab,
  onTabChange,
  isOpen,
  onClose,
}: SidebarProps) {
  const { dict, isSinhala } = useLanguage();
  const { data } = useGetServiceRequestsQuery({ limit: 1 });
  const pending = data?.summary?.totalPending ?? 0;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  return (
    <>
      <div
        className={`lg:hidden fixed inset-0 z-[600] bg-slate-950/40 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-[700] flex flex-col w-64 lg:w-60 bg-white border-r border-slate-200 max-lg:shadow-2xl transition-[transform,visibility] duration-300 ease-out lg:translate-x-0 lg:visible ${
          isOpen ? "translate-x-0" : "-translate-x-full invisible"
        }`}
      >
        <div className="h-[72px] flex items-center justify-between pl-6 pr-3">
          <span className="font-semibold text-[17px] tracking-tight text-slate-900">
            Fertilizer Manager
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={isSinhala ? "මෙනුව වසන්න" : "Close menu"}
            className="lg:hidden p-2 rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 relative overflow-y-auto px-3 py-2">
          <SlidingPill className="rounded-xl bg-emerald-50" />
          {menuGroups.map((group, i) => (
            <div
              key={group[0]}
              className={`space-y-1 ${i > 0 ? "mt-3 pt-3 border-t border-slate-100" : ""}`}
            >
              {group.map((id) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-active={isActive}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      onTabChange(id);
                      onClose();
                    }}
                    className={`relative w-full h-10 flex items-center gap-3 px-3 rounded-xl text-[15px] text-left transition-colors ${
                      isActive
                        ? "text-emerald-700 font-medium"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className="truncate flex-1">{dict.admin.tabs[id]}</span>
                    {id === "requests" && pending > 0 && (
                      <span
                        title={dict.admin.dashboard.pendingRequests}
                        className="min-w-6 h-6 px-2 rounded-full bg-emerald-600 text-white text-xs font-medium flex items-center justify-center tabular-nums"
                      >
                        {pending}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <Link
          to="/"
          className="flex items-center px-6 h-14 border-t border-slate-200 text-sm text-slate-500 hover:text-slate-900 transition-colors"
        >
          {isSinhala ? "වෙබ් අඩවියට යන්න" : "View website"}
        </Link>
      </aside>
    </>
  );
});

export default Sidebar;
