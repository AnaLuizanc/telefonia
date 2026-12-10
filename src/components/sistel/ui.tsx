import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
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
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        toneCls[tone],
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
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
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "navy";
  size?: "sm" | "md";
}) {
  const v = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90",
    navy: "bg-navy text-primary-foreground hover:bg-navy/90",
    outline: "border border-input bg-card text-foreground hover:bg-muted",
    ghost: "text-muted-foreground hover:bg-muted",
  }[variant];
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:opacity-50",
        size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-4 text-sm",
        v,
        className,
      )}
      {...props}
    />
  );
}

export function Label({ children, required }: { children: ReactNode; required?: boolean | undefined }) {
  return (
    <label className="mb-1.5 block text-sm font-medium text-foreground">
      {children} {required && <span className="text-destructive">*</span>}
    </label>
  );
}

export function Th({
  children,
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "bg-sidebar px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-sidebar-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-4 py-3 text-sm", className)} {...props}>
      {children}
    </td>
  );
}
