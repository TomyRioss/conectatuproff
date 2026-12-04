import type { Prisma } from "@/lib/generated/prisma/client";

// Mensajes internos del chat (solo para el profesional). No existe columna que
// los marque, así que se identifican por remitente BOT + prefijo del cuerpo.
const DNI_SHARED_PREFIX = "El cliente compartió el frente de su DNI";

export function buildDniSharedMessageBody(appointmentId: string): string {
  return `${DNI_SHARED_PREFIX} para la reserva. [Ver foto](/api/citas/${appointmentId}/dni-frente)`;
}

// Filtro Prisma que excluye los mensajes internos. Se aplica a toda consulta
// de mensajes que vea el cliente.
export const excludeInternalMessages: Prisma.MessageWhereInput = {
  NOT: { senderRole: "BOT", body: { startsWith: DNI_SHARED_PREFIX } },
};

export function messageVisibilityFilter(role: string | undefined): Prisma.MessageWhereInput {
  return role === "PROFESSIONAL" ? {} : excludeInternalMessages;
}

// Vista previa en listas de conversaciones: reemplaza links markdown por su texto.
export function messagePreview(body: string | null | undefined): string | null {
  if (!body) return null;
  return body.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
