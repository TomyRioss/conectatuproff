"use client";

import { forwardRef, useEffect, useState, type InputHTMLAttributes } from "react";
import { Check, Loader2, X } from "lucide-react";
import FormField from "@/components/auth/FormField";
import { normalizeUsername, USERNAME_MIN_LENGTH } from "@/lib/username";

const DEBOUNCE_MS = 400;

type CheckResult = { name: string; status: "available" | "taken" | "error" };
export type UsernameStatus = "empty" | "short" | "checking" | "available" | "taken" | "error";

/** Normaliza el valor crudo y consulta disponibilidad (debounce 400ms, cancela requests viejos). */
export function useUsernameAvailability(raw: string) {
  const username = normalizeUsername(raw);
  const [result, setResult] = useState<CheckResult | null>(null);

  useEffect(() => {
    if (username.length < USERNAME_MIN_LENGTH) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/register/check-username?username=${encodeURIComponent(username)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`check-username respondió ${res.status}`);
        const data: { available: boolean | null } = await res.json();
        setResult({ name: username, status: data.available ? "available" : "taken" });
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("[UsernameField] no se pudo verificar el username", err);
        setResult({ name: username, status: "error" });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username]);

  let status: UsernameStatus;
  if (!username) status = "empty";
  else if (username.length < USERNAME_MIN_LENGTH) status = "short";
  else status = result?.name === username ? result.status : "checking";

  return { username, status };
}

function UsernameFeedback({ username, status }: { username: string; status: UsernameStatus }) {
  if (status === "empty") return null;

  const base = "flex items-start gap-1.5 text-xs";
  const icon = "mt-px size-3.5 shrink-0";
  const name = <span className="font-semibold break-all" data-testid="username-normalized">{username}</span>;

  let body: React.ReactNode;
  switch (status) {
    case "checking":
      body = (
        <p className={`${base} text-brand-gray`}>
          <Loader2 className={`${icon} animate-spin`} aria-hidden /> Verificando {name}…
        </p>
      );
      break;
    case "available":
      body = (
        <p className={`${base} text-green-700`}>
          <Check className={icon} aria-hidden /> <span>Tu usuario será {name}: disponible</span>
        </p>
      );
      break;
    case "taken":
      body = (
        <p className={`${base} text-red-600`}>
          <X className={icon} aria-hidden /> <span>{name}: ya está en uso</span>
        </p>
      );
      break;
    case "short":
      body = (
        <p className={`${base} text-red-600`}>
          <X className={icon} aria-hidden />
          <span>
            {username ? <>{name}: </> : null}muy corto, mínimo {USERNAME_MIN_LENGTH} caracteres
          </span>
        </p>
      );
      break;
    default:
      body = (
        <p className={`${base} text-red-600`}>
          <X className={icon} aria-hidden /> <span>No pudimos verificar {name}. Reintentá en unos segundos.</span>
        </p>
      );
  }

  return (
    <div role="status" aria-live="polite" data-status={status}>
      {body}
    </div>
  );
}

interface UsernameFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value"> {
  /** Valor crudo tal como lo escribe el usuario (ej. watch("username")). */
  value: string;
  error?: string;
}

/** Input libre de username + feedback del username normalizado y su disponibilidad. */
const UsernameField = forwardRef<HTMLInputElement, UsernameFieldProps>(({ value, error, ...rest }, ref) => {
  const { username, status } = useUsernameAvailability(value ?? "");
  return (
    <div className="flex flex-col gap-1">
      <FormField
        ref={ref}
        label="Nombre de usuario"
        placeholder="Ana López"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        error={error}
        {...rest}
      />
      <UsernameFeedback username={username} status={status} />
    </div>
  );
});

UsernameField.displayName = "UsernameField";
export default UsernameField;
