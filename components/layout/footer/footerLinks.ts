export type FooterLink = { href: string; label: string }
export type FooterGroup = { title: string; links: FooterLink[]; wide?: boolean }

export const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: "Explorar",
    links: [
      { href: "/buscar", label: "Buscar profesionales" },
      { href: "/explore", label: "Explorar categorías" },
      { href: "/explore/profesionales", label: "Ver profesionales" },
      { href: "/#como-funciona", label: "Cómo funciona" },
    ],
  },
  {
    title: "Profesionales",
    links: [
      { href: "/#para-profesionales", label: "Beneficios" },
      { href: "/register/profesional", label: "Publicar servicio" },
      { href: "/profesional/login", label: "Acceso profesionales" },
    ],
  },
  {
    title: "Cuenta",
    wide: true,
    links: [
      { href: "/login", label: "Iniciar sesión" },
      { href: "/register", label: "Crear cuenta" },
      { href: "/register/cliente", label: "Soy cliente" },
      { href: "/favoritos", label: "Mis favoritos" },
    ],
  },
]
