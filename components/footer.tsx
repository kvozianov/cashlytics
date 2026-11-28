import Link from "next/link"
import { Logo } from "./logo"
import { ArrowUpRight } from "./system/arrow"
import { AWARD_LINE } from "./system/award-plate"
import { cn } from "@/lib/utils"

export const GITHUB_URL = "https://github.com/kvozianov/cashlytics"

type FooterLink = { name: string; href: string; external?: boolean }

const columns: { label: string; links: FooterLink[] }[] = [
  {
    label: "Site",
    links: [
      { name: "Home", href: "/" },
      { name: "Services", href: "/services" },
      { name: "Pricing", href: "/pricing" },
      { name: "About", href: "/about" },
    ],
  },
  {
    label: "Demo",
    links: [
      { name: "Live demo", href: "/demo" },
      { name: "How it works", href: "/demo/about" },
    ],
  },
  {
    label: "Source",
    links: [{ name: "GitHub", href: GITHUB_URL, external: true }],
  },
]

const linkClass =
  "group inline-flex min-h-11 items-center gap-1.5 text-[15px] tracking-[-0.01em] text-foreground transition-colors duration-200 hover:text-brand"

type FooterProps = {
  /**
   * Reserve an empty band above the wordmark, marked `data-field-anchor="mark"`,
   * where the landing page's field gathers into the logo.
   */
  fieldAnchor?: boolean
  className?: string
}

export function Footer({ fieldAnchor = false, className }: FooterProps) {
  const year = new Date().getFullYear()
  return (
    <footer className={cn("relative border-t border-border", className)}>
      <div className="mx-auto w-full max-w-[1440px] px-page pt-16 sm:pt-20 lg:pt-24">
        <div className="grid grid-cols-4 gap-x-4 gap-y-12 sm:grid-cols-8 sm:gap-x-6 lg:grid-cols-12">
          <div className="col-span-full sm:col-span-8 lg:col-span-5">
            <Logo className="-ml-px" />
            <p className="mt-6 max-w-[34ch] text-[15px] leading-normal text-muted-foreground">
              A concept for one place to sort income and expenses, estimate tax as you earn and find the weak points in
              a money strategy.
            </p>
          </div>

          {columns.map((column, i) => (
            <nav
              key={column.label}
              aria-label={column.label}
              className={cn("col-span-2 sm:col-span-2 lg:col-span-2", i === 0 && "lg:col-start-7")}
            >
              <p className="t-label text-muted-foreground">{column.label}</p>
              <ul className="mt-4">
                {column.links.map((link) => (
                  <li key={link.name}>
                    {link.external ? (
                      <a href={link.href} target="_blank" rel="noreferrer" className={linkClass}>
                        {link.name}
                        <ArrowUpRight />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    ) : (
                      <Link href={link.href} className={linkClass}>
                        {link.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-16 grid grid-cols-4 gap-x-4 gap-y-3 border-t border-border pt-6 sm:grid-cols-8 sm:gap-x-6 lg:mt-24 lg:grid-cols-12">
          <p className="col-span-full text-sm text-muted-foreground sm:col-span-5 lg:col-span-6">
            Concept prototype, not a financial service. Demo data is fictional and stays in your browser. Tax figures
            are illustrative, not tax advice.
          </p>
          <p className="col-span-full text-sm text-foreground sm:col-span-3 sm:text-right lg:col-span-6">{AWARD_LINE}</p>
        </div>
      </div>

      {fieldAnchor && <div data-field-anchor="mark" aria-hidden="true" className="h-[clamp(16rem,40vw,36rem)]" />}

      <div className="mx-auto w-full max-w-[1440px] px-page">
        <div className="@container">
          <p
            aria-hidden="true"
            className="mt-14 -ml-[0.035em] pb-[5cqw] text-[23.4cqw] leading-[0.8] font-semibold tracking-[-0.045em] whitespace-nowrap select-none sm:mt-20"
          >
            Cashlytics
          </p>
        </div>
        <div className="t-label flex flex-col gap-1 border-t border-border py-5 text-muted-foreground sm:flex-row sm:justify-between">
          <p>&copy; {year} Cashlytics · Prototype by Kirill Vozianov</p>
          <p>Manage · Plan · Learn</p>
        </div>
      </div>
    </footer>
  )
}
