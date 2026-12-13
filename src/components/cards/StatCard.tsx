import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  suffix?: string;
  note?: string;
  icon: LucideIcon;
  accent?: "violet" | "cyan" | "lime" | "danger";
}

export function StatCard({ label, value, suffix, note, icon: Icon, accent = "violet" }: StatCardProps) {
  return (
    <div className={`stat-card stat-card--${accent}`}>
      <span className="stat-card__label">
        <Icon aria-hidden="true" />
        {label}
      </span>
      <div>
        <div className="stat-card__value">
          {value}
          {suffix ? <span className="stat-card__suffix">{suffix}</span> : null}
        </div>
        {note ? <p className="stat-card__note">{note}</p> : null}
      </div>
    </div>
  );
}
