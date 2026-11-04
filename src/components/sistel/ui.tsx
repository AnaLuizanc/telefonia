import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "success" | "danger" | "warning" | "info" | "neutral";

const toneCls: Record<Tone, string> = {
  success: "bg-success/12 text-success border-success/25",
  danger: "bg-destructive/10 text-destructive border-destructive/25",
  warning: "bg-warning/20 text-warning-foreground border-warning/50",
  info: "bg-accent text-accent-foreground border-primary/30",
  neutral: "bg-muted text-muted-foreground border-border",
};

export function Pill({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", toneCls[tone])}>
      {children}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-navy">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Btn({
  variant = "primary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "ghost" | "navy" }) {
  const v = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90",
    navy: "bg-navy text-primary-foreground hover:bg-navy/90",
    outline: "border border-input bg-card text-foreground hover:bg-muted",
    ghost: "text-muted-foreground hover:bg-muted",
  }[variant];
  return (
    <button
      className={cn("inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-50", v, className)}
      {...props}
    />
  );
}

export function Label({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <label className="mb-1.5 block text-sm font-medium text-foreground">
      {children} {required && <span className="text-destructive">*</span>}
    </label>
  );
}

export function Th({ children, className }: { children: ReactNode; className?: string }) {
  return <th className={cn("bg-sidebar px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-sidebar-foreground", className)}>{children}</th>;
}
export function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 text-sm", className)}>{children}</td>;
}
