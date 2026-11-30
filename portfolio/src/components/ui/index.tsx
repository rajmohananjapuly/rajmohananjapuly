"use client";
import * as React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { X, Check, AlertTriangle, Loader2 } from "lucide-react";

// ---------- Toasts ----------
type Toast = { id: number; kind: "ok" | "error" | "info"; text: string };
const ToastCtx = createContext<{ push: (t: Omit<Toast, "id">) => void }>({ push: () => {} });
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { ...t, id }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.kind === "error" ? 6000 : 3200);
  }, []);
  const value = useMemo(() => ({ push }), [push]);
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(380px,calc(100vw-40px))] flex-col gap-2" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-[14px] shadow-2xl backdrop-blur ${t.kind === "error" ? "border-danger/40 bg-danger/15 text-paper" : t.kind === "ok" ? "border-ok/30 bg-ink-2 text-paper" : "border-line bg-ink-2 text-paper"}`}>
            {t.kind === "error" ? <AlertTriangle className="mt-0.5 h-4 w-4 text-danger" /> : <Check className="mt-0.5 h-4 w-4 text-ok" />}
            <span className="flex-1">{t.text}</span>
            <button onClick={() => setList((l) => l.filter((x) => x.id !== t.id))} aria-label="Dismiss" className="text-paper-3 hover:text-paper"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx).push;

// ---------- Form primitives ----------
export function Field({ label, hint, error, children, className = "" }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {error ? <p className="mt-1 text-[12.5px] text-danger">{error}</p> : hint ? <p className="mt-1 text-[12.5px] text-paper-3">{hint}</p> : null}
    </div>
  );
}
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(props, ref) {
  return <input ref={ref} {...props} className={`input ${props.className ?? ""}`} />;
});
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(props, ref) {
  return <textarea ref={ref} rows={4} {...props} className={`input min-h-[96px] resize-y ${props.className ?? ""}`} />;
});
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`input appearance-none ${props.className ?? ""}`} />;
}
export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-ink-3 px-4 py-3">
      <span><span className="block text-[14.5px] font-medium">{label}</span>{description && <span className="block text-[12.5px] text-paper-3">{description}</span>}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 flex-none rounded-full transition ${checked ? "bg-amber" : "bg-ink-4"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-paper transition ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}
export function Spinner({ className = "h-4 w-4" }: { className?: string }) { return <Loader2 className={`animate-spin ${className}`} />; }

// ---------- Dialog / Confirm ----------
export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => { const d = ref.current; if (!d) return; const h = () => onClose(); d.addEventListener("close", h); return () => d.removeEventListener("close", h); }, [onClose]);
  return (
    <dialog ref={ref} className={`m-auto w-[min(${wide ? "1100px" : "560px"},calc(100vw-32px))] rounded-2xl border border-line bg-ink-2 p-0 text-paper shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm`} style={{ maxWidth: wide ? 1100 : 560, width: "calc(100vw - 32px)" }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h3 className="text-[16px] font-semibold">{title}</h3>
        <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-paper-3 hover:bg-ink-3 hover:text-paper"><X className="h-4 w-4" /></button>
      </div>
      <div className="max-h-[80vh] overflow-y-auto p-5">{children}</div>
    </dialog>
  );
}
export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = "Delete", danger = true, busy }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: React.ReactNode; confirmLabel?: string; danger?: boolean; busy?: boolean }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="text-[14.5px] text-paper-2">{body}</div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
        <button className={danger ? "btn-danger" : "btn-primary"} onClick={onConfirm} disabled={busy}>{busy && <Spinner />}{confirmLabel}</button>
      </div>
    </Dialog>
  );
}

// ---------- Misc ----------
export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = { published: "bg-ok/15 text-ok", draft: "bg-amber/15 text-amber", archived: "bg-ink-4 text-paper-3" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11.5px] font-semibold capitalize ${map[status] ?? "bg-ink-4 text-paper-2"}`}>{status}</span>;
}
export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-[17px] font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-md text-[14px] text-paper-3">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; badge?: string | number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" className="scrollbar-none flex gap-1 overflow-x-auto rounded-full border border-line bg-ink-3 p-1">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={`whitespace-nowrap rounded-full px-4 py-2 text-[13.5px] font-medium transition ${value === t.id ? "bg-ink text-paper shadow" : "text-paper-2 hover:text-paper"}`}>
          {t.label}{t.badge !== undefined && <span className="ml-1.5 text-paper-3">{t.badge}</span>}
        </button>
      ))}
    </div>
  );
}
