import Link from "next/link"
import type { FooterGroup } from "./footerLinks"

const linkCls =
  "inline-flex min-h-[44px] items-center rounded text-sm text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline hover:decoration-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"

export default function FooterLinkGroup({ group }: { group: FooterGroup }) {
  const headingId = `footer-${group.title.toLowerCase()}`
  return (
    <nav
      aria-labelledby={headingId}
      className={group.wide ? "col-span-2 lg:col-span-1" : undefined}
    >
      <h2
        id={headingId}
        className="border-b border-white/10 pb-2 text-xs font-semibold uppercase tracking-wider text-white"
      >
        {group.title}
      </h2>
      <ul
        className={
          group.wide
            ? "mt-1 grid grid-cols-2 gap-x-4 lg:grid-cols-1"
            : "mt-1"
        }
      >
        {group.links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={linkCls}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
