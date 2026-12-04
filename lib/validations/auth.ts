import { z } from "zod";
import { normalizeUsername, USERNAME_MIN_LENGTH } from "@/lib/username";

export { normalizeUsername };

const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(USERNAME_MIN_LENGTH, `Mínimo ${USERNAME_MIN_LENGTH} caracteres (letras o números)`)
      .regex(/^[a-z0-9_]+$/, "Solo letras, números y _")
  );

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
});

export const clientRegisterSchema = z.object({
  firstName: z.string().min(1, "Requerido"),
  lastName: z.string().min(1, "Requerido"),
  username: usernameSchema,
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
  phone: z.string().optional(),
  location: z.string().min(1, "Requerido"),
});

export const completeProfileSchema = z.object({
  username: usernameSchema,
  password: z.string().min(8, "Mínimo 8 caracteres"),
});

export const completeProfileFormSchema = completeProfileSchema
  .extend({ confirmPassword: z.string().min(1, "Requerido") })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export const professionalRegisterSchema = z.object({
  firstName: z.string().min(1, "Requerido"),
  lastName: z.string().min(1, "Requerido"),
  username: usernameSchema,
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
  specialty: z.string().min(3, "Mínimo 3 caracteres"),
  phone: z.string().min(1, "Requerido"),
  location: z.string().min(1, "Requerido"),
});

export const clientRegisterFormSchema = clientRegisterSchema
  .omit({ location: true })
  .extend({
    confirmPassword: z.string().min(1, "Requerido"),
    province: z.string().min(1, "Requerido"),
    municipality: z.string().min(1, "Requerido"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export const professionalRegisterFormSchema = professionalRegisterSchema
  .omit({ location: true })
  .extend({
    confirmPassword: z.string().min(1, "Requerido"),
    // `error` cubre el caso undefined (campo nunca tocado): evita el mensaje crudo de zod en inglés.
    province: z.string({ error: "Elegí una provincia" }).min(1, "Elegí una provincia"),
    municipality: z.string({ error: "Elegí un municipio" }).min(1, "Elegí un municipio"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;
export type CompleteProfileFormInput = z.infer<typeof completeProfileFormSchema>;
export type ClientRegisterInput = z.infer<typeof clientRegisterSchema>;
export type ClientRegisterFormInput = z.infer<typeof clientRegisterFormSchema>;
export type ProfessionalRegisterInput = z.infer<typeof professionalRegisterSchema>;
export type ProfessionalRegisterFormInput = z.infer<typeof professionalRegisterFormSchema>;
