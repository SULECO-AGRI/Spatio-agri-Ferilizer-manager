import { useState, lazy, Suspense, useCallback, useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import type { TabId } from "@/types";
import { Sidebar, Topbar, AdminTabSkeleton } from "@/components/layout";
import { authService } from "@/services/authService";
import { isAdminUser } from "@/types/auth";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

// Dynamic Code-Splitting for Feature Views
const DashboardView = lazy(() =>
  import("@/features/dashboard").then((m) => ({ default: m.DashboardView })),
);
const ServiceRequestsView = lazy(() =>
  import("@/features/requests").then((m) => ({ default: m.ServiceRequestsView })),
);
const PilotManagementView = lazy(() =>
  import("@/features/pilots").then((m) => ({ default: m.PilotManagementView })),
);
const FarmersListView = lazy(() =>
  import("@/features/farmers").then((m) => ({ default: m.FarmersListView })),
);
const FieldsManagementView = lazy(() =>
  import("@/features/fields").then((m) => ({ default: m.FieldsManagementView })),
);
const ReportsView = lazy(() =>
  import("@/features/reports").then((m) => ({ default: m.ReportsView })),
);
const PaymentsView = lazy(() =>
  import("@/features/payments").then((m) => ({ default: m.PaymentsView })),
);
const SettingsView = lazy(() =>
  import("@/features/settings").then((m) => ({ default: m.SettingsView })),
);
const UserProfileView = lazy(() =>
  import("@/features/profile").then((m) => ({ default: m.UserProfileView })),
);

const TAB_IDS: TabId[] = [
  "dashboard",
  "requests",
  "pilots",
  "farmers",
  "fields",
  "reports",
  "payments",
  "settings",
  "profile",
];

/** The open page and record live in the URL, so refresh, back and shared links work. */
interface AdminSearch {
  tab?: TabId;
  id?: number;
}

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): AdminSearch => {
    const tab = TAB_IDS.find((t) => t === search.tab);
    const id = Number(search.id);
    return {
      tab: tab === "dashboard" ? undefined : tab,
      id: tab && Number.isInteger(id) && id > 0 ? id : undefined,
    };
  },
  beforeLoad: () => {
    if (typeof window !== "undefined") {
      const token = authService.getStoredToken();
      const user = authService.getStoredUser();
      if (!token || !user || !isAdminUser(user)) {
        throw redirect({
          to: "/",
        });
      }
    }
  },
  component: AdminPage,
});

function AdminPage() {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const { isSinhala } = useLanguage();
  const navigate = useNavigate();
  const { tab = "dashboard", id = null } = Route.useSearch();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isAdmin)) {
      navigate({ to: "/" });
    }
  }, [isAuthenticated, isAdmin, isLoading, navigate]);

  const open = useCallback(
    (nextTab: TabId, nextId?: number | null) => {
      navigate({
        to: "/admin",
        search: {
          tab: nextTab === "dashboard" ? undefined : nextTab,
          id: nextId ?? undefined,
        },
      });
    },
    [navigate],
  );
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const openProfile = useCallback(() => open("profile"), [open]);
  const selectId = useCallback((nextId: number | null) => open(tab, nextId), [open, tab]);

  const shellClass = `admin-ui min-h-screen ${isSinhala ? "font-sinhala" : ""}`;

  if (!isAuthenticated || !isAdmin) {
    return <div className={shellClass} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={shellClass}>
        <Sidebar activeTab={tab} onTabChange={open} isOpen={isMenuOpen} onClose={closeMenu} />

        <div className="lg:pl-60 min-h-screen flex flex-col">
          <Topbar onOpenMenu={openMenu} onOpenItem={open} onOpenProfile={openProfile} />

          <main className="flex-1 w-full max-w-[1560px] mx-auto px-4 pt-2 pb-10 lg:px-8">
            <Suspense fallback={<AdminTabSkeleton />}>
              {tab === "dashboard" && <DashboardView onOpen={open} />}
              {tab === "requests" && (
                <ServiceRequestsView selectedId={id} onSelect={selectId} onOpen={open} />
              )}
              {tab === "pilots" && (
                <PilotManagementView selectedId={id} onSelect={selectId} onOpen={open} />
              )}
              {tab === "farmers" && (
                <FarmersListView selectedId={id} onSelect={selectId} onOpen={open} />
              )}
              {tab === "fields" && (
                <FieldsManagementView selectedId={id} onSelect={selectId} onOpen={open} />
              )}
              {tab === "reports" && <ReportsView onOpen={open} />}
              {tab === "payments" && <PaymentsView onOpen={open} />}
              {tab === "settings" && <SettingsView />}
              {tab === "profile" && <UserProfileView />}
            </Suspense>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
