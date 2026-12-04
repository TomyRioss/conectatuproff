import { Crown } from "lucide-react";

type ProBadgeProps = {
  className?: string;
  /** Muestra el texto "Perfil Pro+" (ej. pantalla de planes). Por defecto solo el icono. */
  withLabel?: boolean;
};

export function ProBadge({ className = "", withLabel = false }: ProBadgeProps) {
  if (withLabel) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-semibold text-white bg-gradient-to-r from-brand-violet to-brand-green px-2.5 py-1 rounded-full shadow-sm ${className}`}
      >
        <Crown size={12} className="fill-white" aria-hidden="true" />
        Perfil Pro+
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label="Perfil Pro+"
      title="Perfil Pro+"
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-brand-violet to-brand-green text-white shadow-sm ${className}`}
    >
      <Crown size={16} className="fill-white" aria-hidden="true" />
    </span>
  );
}
