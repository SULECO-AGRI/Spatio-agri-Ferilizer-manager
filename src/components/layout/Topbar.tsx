import { memo } from "react";
import { LogOut, Menu } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { IconButton } from "@/components/common/Button";
import type { TabId } from "@/types";
import { GlobalSearch } from "./GlobalSearch";

interface TopbarProps {
  onOpenMenu: () => void;
  onOpenItem: (tab: TabId, id: number) => void;
  onOpenProfile: () => void;
}

export const Topbar = memo(function Topbar({ onOpenMenu, onOpenItem, onOpenProfile }: TopbarProps) {
  const { user, logout } = useAuth();
  const { dict, isSinhala, setLanguage } = useLanguage();
  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : dict.common.administrator;

  return (
    <header className="sticky top-0 z-[550] topbar h-[72px] flex items-center justify-between gap-3 px-4 lg:px-8">
      <IconButton
        label={isSinhala ? "මෙනුව විවෘත කරන්න" : "Open menu"}
        onClick={onOpenMenu}
        className="lg:hidden"
      >
        <Menu className="w-5 h-5" />
      </IconButton>

      <GlobalSearch onOpen={onOpenItem} />

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          lang={isSinhala ? "en" : "si"}
          onClick={() => setLanguage(isSinhala ? "en" : "si")}
          className={`btn h-9 px-3.5 rounded-full text-[13px] text-slate-600 hover:bg-white hover:text-slate-900 ${
            isSinhala ? "" : "font-sinhala"
          }`}
        >
          {isSinhala ? "English" : "සිංහල"}
        </button>
        <button
          type="button"
          onClick={onOpenProfile}
          className="hidden sm:block btn h-9 px-3.5 rounded-full text-[13px] font-medium text-slate-800 hover:bg-white max-w-44 truncate"
        >
          {fullName}
        </button>
        <IconButton label={isSinhala ? "ඉවත් වන්න" : "Sign out"} onClick={() => logout()}>
          <LogOut className="w-4 h-4" />
        </IconButton>
      </div>
    </header>
  );
});

export default Topbar;
