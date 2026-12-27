import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { Button, IconButton } from "./Button";

export interface ToastData {
  message: string;
  type?: "success" | "error";
}

/** Short confirmation in the corner. Closes by itself after 4.5 seconds. */
export function Toast({ toast, onClose }: { toast: ToastData | null; onClose: () => void }) {
  const { isSinhala } = useLanguage();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 4500);
    return () => clearTimeout(timer);
    // A new toast restarts the timer; a new onClose must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  const isError = toast?.type === "error";

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.message}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, transition: { duration: 0.18 } }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          role={isError ? "alert" : "status"}
          className="fixed bottom-6 right-6 max-sm:left-6 z-[10000] flex items-center gap-3 max-w-sm pl-5 pr-2 py-2 rounded-2xl bg-(--admin-ink) text-white text-sm shadow-2xl"
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${isError ? "bg-rose-400" : "bg-emerald-300"}`}
          />
          <span className="flex-1">{toast.message}</span>
          <IconButton
            label={isSinhala ? "වසන්න" : "Close"}
            onClick={onClose}
            className="text-white/70 hover:!bg-white/10 hover:!text-white"
          >
            <X className="w-4 h-4" />
          </IconButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { dict } = useLanguage();
  return (
    <div
      role="alert"
      className="flex items-center gap-3 pl-5 pr-3 py-3 min-h-14 rounded-2xl bg-rose-50 text-sm text-rose-800"
    >
      <span className="flex-1">{message}</span>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          {dict.common.retry}
        </Button>
      )}
    </div>
  );
}
