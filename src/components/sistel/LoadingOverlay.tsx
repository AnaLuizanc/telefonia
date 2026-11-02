import { Loader2 } from "lucide-react";

export function LoadingOverlay({ show, label = "Salvando..." }: { show: boolean; label?: string }) {
  if (!show) return null;
  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-[60] grid place-items-center bg-navy/40">
      <div className="card-surface flex items-center gap-3 px-6 py-4 text-sm font-medium">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        {label}
      </div>
    </div>
  );
}
