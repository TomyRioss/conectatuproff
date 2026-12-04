import { Crown } from "lucide-react";

type ProBadgeProps = {
  className?: string;
};

export function ProBadge({ className = "" }: ProBadgeProps) {
  return (
    <span
      role="img"
      aria-label="Profesional Pro +"
      title="Profesional Pro +"
      data-testid="pro-badge"
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-violet-700 to-brand-violet px-2 py-0.5 text-xs font-semibold leading-5 text-white shadow-sm ${className}`}
    >
      <Crown size={12} className="fill-white" aria-hidden="true" />
      <span aria-hidden="true">Pro +</span>
    </span>
  );
}
