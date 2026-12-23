"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import FormField from "@/components/auth/FormField";
import UsernameField from "@/components/auth/UsernameField";
import PasswordInput from "@/components/auth/PasswordInput";
import ArgentinaLocationSelect from "@/components/auth/ArgentinaLocationSelect";
import SpecialtyAutocomplete from "@/components/auth/SpecialtyAutocomplete";
import { professionalRegisterFormSchema, type ProfessionalRegisterFormInput } from "@/lib/validations/auth";

const STEPS = [
  { label: "Datos básicos" },
  { label: "Teléfono y ubicación" },
];

const STEP_FIELDS: (keyof ProfessionalRegisterFormInput)[][] = [
  ["firstName", "lastName", "username", "email", "password", "confirmPassword", "specialty"],
  ["phone", "province", "municipality"],
];

export default function ProfessionalRegisterForm() {
  const router = useRouter();
  const { update } = useSession();
  const [step, setStep] = useState(0);

  const {
    register,
    handleSubmit,
    trigger,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProfessionalRegisterFormInput>({ resolver: zodResolver(professionalRegisterFormSchema) });

  async function next() {
    const fields = STEP_FIELDS[step];
    if (fields.length > 0) {
      const valid = await trigger(fields);
      if (!valid) return;
    }
    setStep((s) => s + 1);
  }

  const isLastStep = step === STEPS.length - 1;

  // Solo el último paso envía. Enter en un input de pasos previos avanza (con validación del paso).
  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!isLastStep) {
      e.preventDefault();
      return;
    }
    return handleSubmit(onSubmit, onInvalid)(e);
  }

  function handleFormKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key !== "Enter" || isLastStep) return;
    if (!(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    void next();
  }

  function prev() {
    setStep((s) => s - 1);
  }

  function onInvalid(fieldErrors: Record<string, unknown>) {
    const invalidFields = Object.keys(fieldErrors) as (keyof ProfessionalRegisterFormInput)[];
    const firstStepWithError = STEP_FIELDS.findIndex((fields) =>
      fields.some((f) => invalidFields.includes(f))
    );
    if (firstStepWithError !== -1) setStep(firstStepWithError);
    toast.error("Revisá los datos marcados, hay campos incompletos o inválidos.");
  }

  async function onSubmit(data: ProfessionalRegisterFormInput) {
    try {
      const formData = new FormData();
      formData.append("firstName", data.firstName);
      formData.append("lastName", data.lastName);
      formData.append("username", data.username);
      formData.append("email", data.email);
      formData.append("password", data.password);
      formData.append("specialty", data.specialty);
      formData.append("phone", data.phone);
      formData.append("location", `${data.province}, ${data.municipality}`);

      const res = await fetch("/api/register/profesional", {
        method: "POST",
        body: formData,
      });

      const body = await res.json();

      if (res.status === 409) {
        if (body.error === "USERNAME_TAKEN") {
          setError("username", { message: "Este nombre de usuario ya está en uso" });
        } else {
          setError("email", { message: "Este email ya está registrado" });
        }
        setStep(0);
        return;
      }

      if (res.status === 400 && body.issues) {
        const fields = body.issues.fieldErrors as Record<string, string[]>;
        for (const [field, msgs] of Object.entries(fields)) {
          setError(field as keyof ProfessionalRegisterFormInput, { message: msgs[0] });
        }
        return;
      }

      if (!res.ok) {
        toast.error("Ocurrió un error, intentá de nuevo.");
        return;
      }

      await signIn("credentials", { email: data.email, password: data.password, redirect: false });
      await update({ role: "PROFESSIONAL" });
      toast.success("¡Tu perfil profesional ya está activo!");
      router.push("/profesional/perfil?bienvenida=1");
    } catch {
      toast.error("Ocurrió un error, intentá de nuevo.");
    }
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Progress bar */}
      <div className="flex items-center gap-1.5">
        {STEPS.map((s, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div
              className={`h-1.5 w-full rounded-full transition-colors duration-300 ${
                i <= step ? "bg-brand-violet" : "bg-gray-200"
              }`}
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-brand-gray -mt-3">
        Paso {step + 1} de {STEPS.length} — {STEPS[step].label}
      </p>

      <form onSubmit={handleFormSubmit} onKeyDown={handleFormKeyDown} className="flex flex-col gap-3 sm:gap-4">
        {/* Step 0: datos básicos */}
        {step === 0 && (
          <>
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
              <FormField
                label="Nombre"
                placeholder="Ana"
                error={errors.firstName?.message}
                {...register("firstName")}
              />
              <FormField
                label="Apellido"
                placeholder="López"
                error={errors.lastName?.message}
                {...register("lastName")}
              />
            </div>
            <UsernameField
              value={watch("username") ?? ""}
              error={errors.username?.message}
              {...register("username")}
            />
            <FormField
              label="Email"
              type="email"
              placeholder="tu@email.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <PasswordInput
              label="Contraseña"
              placeholder="Mínimo 8 caracteres"
              error={errors.password?.message}
              {...register("password")}
            />
            <PasswordInput
              label="Confirmar contraseña"
              placeholder="Repetí tu contraseña"
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />
            <SpecialtyAutocomplete
              value={watch("specialty")}
              onChange={(v) => setValue("specialty", v, { shouldValidate: true })}
              error={errors.specialty?.message}
            />
          </>
        )}

        {/* Step 1: teléfono + ubicación (último paso) */}
        {step === 1 && (
          <>
            <FormField
              label="Teléfono"
              type="tel"
              placeholder="+54 11 1234-5678"
              error={errors.phone?.message}
              {...register("phone")}
            />
            <ArgentinaLocationSelect
              provinciaValue={watch("province") ?? ""}
              municipioValue={watch("municipality") ?? ""}
              onProvinciaChange={(v) => setValue("province", v, { shouldValidate: true })}
              onMunicipioChange={(v) => setValue("municipality", v, { shouldValidate: true })}
              provinciaError={errors.province?.message}
              municipioError={errors.municipality?.message}
            />
          </>
        )}

        {/* Navigation */}
        <div className="sticky bottom-0 -mx-1 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 pt-2 pb-1 lg:static lg:bg-transparent lg:p-0 flex gap-3 mt-2 justify-between">
          {step > 0 && (
            <button
              type="button"
              onClick={prev}
              className="rounded-xl border border-gray-200 px-5 py-3.5 lg:py-3 min-h-[48px] lg:min-h-0 text-[15px] lg:text-sm font-medium text-brand-dark hover:bg-gray-50 active:bg-gray-100 transition-colors cursor-pointer shrink-0"
            >
              Anterior
            </button>
          )}

          {/* key distinto: evita que React reutilice el mismo <button> DOM al cambiar type
              button -> submit en pleno click, lo que disparaba un submit fantasma en el paso 2. */}
          {!isLastStep ? (
            <button
              key="next"
              type="button"
              onClick={next}
              className="flex-1 rounded-xl bg-brand-violet py-3.5 lg:py-3 min-h-[48px] lg:min-h-0 text-[15px] lg:text-sm font-semibold text-white hover:opacity-90 active:scale-[0.99] transition cursor-pointer"
            >
              Siguiente
            </button>
          ) : (
            <button
              key="submit"
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-xl bg-brand-violet py-3.5 lg:py-3 min-h-[48px] lg:min-h-0 text-[15px] lg:text-sm font-semibold text-white hover:opacity-90 active:scale-[0.99] transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Creando cuenta..." : "Crear cuenta profesional"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
