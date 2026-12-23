import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getOwnUsername } from "@/lib/professional";

export default async function ProfesionalPerfilRedirect({
  searchParams,
}: {
  searchParams: Promise<{ bienvenida?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { hasProfessional, username } = await getOwnUsername(session.user.id);
  if (!hasProfessional) redirect("/profesional/onboarding");
  if (!username) redirect("/");

  // Recién registrado: conservar la marca que abre el alta del primer servicio.
  const { bienvenida } = await searchParams;
  redirect(`/profesional/dashboard/perfil/${username}${bienvenida === "1" ? "?bienvenida=1" : ""}`);
}
