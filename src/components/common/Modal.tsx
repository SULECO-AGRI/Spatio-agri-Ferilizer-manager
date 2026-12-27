import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useText } from "@/hooks/useText";
import { Button, IconButton } from "./Button";

const EASE = [0.22, 1, 0.36, 1] as const;
const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

interface ModalProps {
  open: boolean;
  title: ReactNode;
  subtitle?: ReactNode;
  size?: keyof typeof widths;
  /** Blocks closing while something is being saved */
  busy?: boolean;
  footer?: ReactNode;
  flush?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({
  open,
  title,
  subtitle,
  size = "md",
  busy = false,
  footer,
  flush = false,
  onClose,
  children,
}: ModalProps) {
  const t = useText();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  closeRef.current = onClose;
  busyRef.current = busy;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) closeRef.current();
      if (e.key !== "Tab" || !panelRef.current) return;
      // Keep keyboard focus inside the dialog
      const items = panelRef.current.querySelectorAll<HTMLElement>(
        "a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)",
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          key="dialog"
          className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-[3px]"
            onClick={() => !busy && onClose()}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.16 } }}
            transition={{ duration: 0.38, ease: EASE }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`relative w-full ${widths[size]} max-h-[92vh] flex flex-col bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl outline-none overflow-hidden`}
          >
            <header className="flex items-start justify-between gap-4 pl-6 pr-4 pt-5 pb-3">
              <div className="min-w-0 py-1">
                <h2 id={titleId} className="text-lg font-semibold text-slate-900">
                  {title}
                </h2>
                {subtitle && <div className="mt-0.5 text-[13px] text-slate-500">{subtitle}</div>}
              </div>
              <IconButton label={t("Close", "වසන්න")} onClick={onClose} disabled={busy}>
                <X className="w-4 h-4" />
              </IconButton>
            </header>
            <div className={`flex-1 min-h-0 overflow-y-auto ${flush ? "" : "px-6 pt-2 pb-6"}`}>
              {children}
            </div>
            {footer && (
              <footer className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100">
                {footer}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface ConfirmDeleteProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => Promise<unknown>;
}

/** Delete confirmation. Stays open and shows the reason if deleting fails. */
export function ConfirmDelete({ open, title, children, onClose, onConfirm }: ConfirmDeleteProps) {
  const t = useText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setError(null);
  }, [open]);

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(
        errorMessage(
          err,
          t("Could not delete. Try again.", "මැකීමට නොහැකි විය. නැවත උත්සාහ කරන්න."),
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      size="sm"
      title={title}
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            {t("Cancel", "අවලංගු කරන්න")}
          </Button>
          <Button busy={busy} onClick={handleConfirm} variant="danger">
            {t("Delete", "මකන්න")}
          </Button>
        </>
      }
    >
      <div className="text-sm text-slate-600">{children}</div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-700">
          {error}
        </p>
      )}
    </Modal>
  );
}

/** Message from an API error, or the fallback */
export function errorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { message?: unknown }; message?: unknown } | null;
  const message = e?.data?.message ?? e?.message;
  return typeof message === "string" && message ? message : fallback;
}
