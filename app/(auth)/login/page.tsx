"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import Link from "next/link";
import FormField from "@/components/auth/FormField";
import PasswordInput from "@/components/auth/PasswordInput";
import AuthShell from "@/components/auth/AuthShell";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Respetar el destino original (ej. /perfil/profesional/x/agendar),
  // validando que sea un path interno para evitar redirects abiertos.
  const rawCallbackUrl = searchParams.get("callbackUrl");
  const callbackUrl =
    rawCallbackUrl && rawCallbackUrl.startsWith("/") && !rawCallbackUrl.startsWith("//") ? rawCallbackUrl : "/";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    const error = searchParams.get("error");
    if (!error || error === "undefined") return;
    if (error === "PENDING_REVIEW") {
      toast.error("Tu cuenta está en revisión. Te avisaremos por email cuando sea aprobada.");
    } else if (error === "BANNED") {
      toast.error("Tu cuenta fue suspendida. Contactá a soporte.");
    } else if (error === "OAuthAccountNotLinked") {
      toast.error("Ese email ya tiene una cuenta con contraseña. Ingresá con email y contraseña.");
    } else {
      toast.error("Email o contraseña incorrectos.");
    }
  }, [searchParams]);

  async function onSubmit(data: LoginInput) {
    try {
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        if (result.error === "PENDING_REVIEW") {
          toast.error("Tu cuenta está en revisión. Te avisaremos por email cuando sea aprobada.");
        } else if (result.error === "BANNED") {
          toast.error("Tu cuenta fue suspendida. Contactá a soporte.");
        } else {
          toast.error("Email o contraseña incorrectos.");
        }
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      toast.error("Ocurrió un error, intentá de nuevo.");
    }
  }

  return (
    <AuthShell
      imageSrc="https://images.pexels.com/photos/3184418/pexels-photo-3184418.jpeg?auto=compress&cs=tinysrgb&w=1260&h=900&dpr=2"
      imageAlt="Personas conectándose con profesionales"
      gradientClass="bg-gradient-to-br from-brand-dark/80 via-brand-dark/50 to-brand-green/60"
      headerAction={
        <>
          <span className="hidden min-[480px]:inline lg:hidden xl:inline">¿Sos profesional? </span>
          <Link href="/profesional/login" className="text-brand-violet font-medium hover:underline">
            Ingresá acá
          </Link>
        </>
      }
    >
      <div>
        <div className="mb-6 lg:mb-8">
          <h1 className="text-[22px] leading-tight sm:text-2xl font-bold text-brand-dark font-display">Bienvenido de vuelta</h1>
          <p className="text-brand-gray text-sm mt-1">Ingresá a tu cuenta</p>
        </div>

        <div className="mb-5 sm:mb-6 flex flex-col gap-3 sm:gap-4">
          <GoogleSignInButton callbackUrl={callbackUrl} />
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs text-brand-gray whitespace-nowrap">o con tu email</span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3 sm:gap-4">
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

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 w-full rounded-xl bg-brand-green py-3.5 lg:py-3 min-h-[48px] text-[15px] lg:text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-60 active:scale-[0.99]"
          >
            {isSubmitting ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <div className="mt-6 border-t border-gray-200 pt-5 pb-2 text-center text-sm text-brand-gray">
          <p>
            ¿No tenés cuenta?{" "}
            <Link href="/register" className="text-brand-violet font-medium hover:underline">
              Registrate
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
