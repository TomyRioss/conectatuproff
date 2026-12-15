export type ChatAudience = "guest" | "client" | "professional";

export type QuickAction = { label: string; href: string };

export function audienceFromRole(role?: string | null): ChatAudience {
  if (role === "PROFESSIONAL") return "professional";
  if (role === "CLIENT") return "client";
  return "guest";
}

export function firstName(name?: string | null): string | null {
  const first = name?.trim().split(/\s+/)[0];
  return first || null;
}

export function buildGreeting(name: string | null): string {
  const hola = name ? `¡Hola, ${name}!` : "¡Hola!";
  return `${hola} Soy Mora, la asistente de Conecta Tu Proff. Contame qué necesitás y te doy una mano.`;
}

const SUGGESTIONS: Record<ChatAudience, string[]> = {
  guest: [
    "Busco un plomero en Palermo",
    "¿Cuánto cuesta un servicio?",
    "¿Cómo reservo un turno?",
  ],
  client: [
    "Busco un profesional cerca mío",
    "¿Cómo reservo un turno?",
    "¿Cómo cancelo un turno?",
  ],
  professional: [
    "¿Cómo mejoro mi perfil?",
    "¿Cómo gestiono mi agenda?",
    "¿Cómo publico un servicio?",
  ],
};

const ACTIONS: Record<ChatAudience, QuickAction[]> = {
  guest: [
    { label: "Buscar profesionales", href: "/buscar" },
    { label: "Explorar", href: "/explore" },
    { label: "Ofrecer mis servicios", href: "/register/profesional" },
  ],
  client: [
    { label: "Buscar profesionales", href: "/buscar" },
    { label: "Mis turnos", href: "/cliente/turnos" },
    { label: "Favoritos", href: "/favoritos" },
  ],
  professional: [
    { label: "Mi agenda", href: "/profesional/agenda" },
    { label: "Mi perfil", href: "/profesional/perfil" },
    { label: "Mis servicios", href: "/profesional/servicios" },
  ],
};

export function suggestionsFor(audience: ChatAudience, pathname: string | null): string[] {
  if (audience === "guest" && pathname?.startsWith("/perfil/profesional")) {
    return ["¿Cómo reservo con este profesional?", "¿Cómo contacto al profesional?", "¿Cuánto cuesta?"];
  }
  return SUGGESTIONS[audience];
}

export function actionsFor(audience: ChatAudience): QuickAction[] {
  return ACTIONS[audience];
}
