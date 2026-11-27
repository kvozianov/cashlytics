"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Logo } from "./logo"
import { ThemeSwitch, ThemeToggle } from "./theme-toggle"
import { ButtonLink } from "./system/button"
import { cn } from "@/lib/utils"

const navigation = [
  { name: "Home", href: "/" },
  { name: "Services", href: "/services" },
  { name: "Pricing", href: "/pricing" },
  { name: "About", href: "/about" },
]

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true })
  return () => window.removeEventListener("scroll", onChange)
}

/** true once the page has moved off the top. */
function useScrolled(threshold = 8) {
  return useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > threshold,
    () => false,
  )
}

// Shared by the three floating pieces: clear at the top of the page, a hairline pill over content.
const floating = "border transition-[background-color,border-color] duration-250 ease-out"
const floatingOn = "border-border bg-background/85 backdrop-blur-md"
const floatingOff = "border-transparent"

/**
 * Marketing header: logo, a centred pill of page links, theme and the demo.
 * Over the page it floats as hairline pills with a light blur. Phones get a
 * full-screen menu.
 */
export function Header() {
  const pathname = usePathname() ?? "/"
  const scrolled = useScrolled()

  return (
    <>
      <a
        href="#main"
        className="t-label fixed top-3 left-3 z-[70] inline-flex h-10 -translate-y-16 items-center rounded-full bg-foreground px-4 text-background transition-transform duration-200 ease-out focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <header className="fixed inset-x-0 top-0 z-50">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-page sm:h-[4.5rem] md:grid md:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0">
            <Logo className={cn("-ml-3 h-11 rounded-full px-3", floating, scrolled ? floatingOn : floatingOff)} />
          </div>

          <nav aria-label="Main" className="hidden md:block">
            <ul className={cn("flex h-11 items-center rounded-full px-1", floating, scrolled ? floatingOn : floatingOff)}>
              {navigation.map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group t-label relative flex h-9 items-center rounded-full px-3.5 transition-colors duration-200 lg:px-4",
                        active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.name}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute bottom-1.5 left-1/2 h-[2px] w-3 -translate-x-1/2 transition-transform duration-200 ease-out",
                          active
                            ? "scale-x-100 bg-brand"
                            : "scale-x-0 bg-current group-hover:scale-x-100 group-focus-visible:scale-x-100",
                        )}
                      />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex items-center justify-end gap-2">
            <ThemeToggle
              className={cn("hidden rounded-full md:inline-flex", floating, scrolled ? floatingOn : floatingOff)}
            />
            <ButtonLink href="/demo" size="sm" className="hidden h-10 md:inline-flex">
              Open demo
            </ButtonLink>
            <MobileMenu pathname={pathname} scrolled={scrolled} />
          </div>
        </div>
      </header>
    </>
  )
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className="relative block h-3 w-4">
      <span
        className={cn(
          "absolute top-0.5 left-0 h-[2px] w-4 origin-center bg-current transition-transform duration-200 ease-out",
          open && "translate-y-1 rotate-45",
        )}
      />
      <span
        className={cn(
          "absolute bottom-0.5 left-0 h-[2px] w-4 origin-center bg-current transition-transform duration-200 ease-out",
          open && "-translate-y-1 -rotate-45",
        )}
      />
    </span>
  )
}

function MobileMenu({ pathname, scrolled }: { pathname: string; scrolled: boolean }) {
  // Remembers the path it was opened on, so it closes itself after navigation.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null)

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger
        className={cn(
          "t-label -mr-3 inline-flex h-11 items-center gap-2.5 rounded-full px-4 text-foreground md:hidden",
          floating,
          scrolled ? floatingOn : floatingOff,
        )}
      >
        Menu
        <MenuIcon open={false} />
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          data-lenis-prevent=""
          className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-background data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200 md:hidden"
        >
          <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Pages of the site, the theme and the live demo.</DialogPrimitive.Description>
          <div className="flex h-16 shrink-0 items-center justify-between px-page sm:h-[4.5rem]">
            <Logo className="-ml-3 h-11 rounded-full border border-transparent px-3" />
            <DialogPrimitive.Close className="t-label -mr-3 inline-flex h-11 items-center gap-2.5 rounded-full border border-transparent px-4 text-foreground">
              Close
              <MenuIcon open />
            </DialogPrimitive.Close>
          </div>

          <nav aria-label="Main" className="px-page pt-6">
            <ul className="border-t border-border">
              {navigation.map((item, i) => {
                const active = isActive(pathname, item.href)
                return (
                  <li key={item.href} className="border-b border-border">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className="group flex min-h-16 items-center gap-4 py-3"
                    >
                      <span className="t-label w-6 text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                      <span
                        className={cn(
                          "text-[2.5rem] leading-none font-medium tracking-[-0.035em]",
                          active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground",
                        )}
                      >
                        {item.name}
                      </span>
                      {active && <span aria-hidden="true" className="ml-auto h-[2px] w-6 bg-brand" />}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="mt-auto flex flex-col gap-6 px-page pt-12 pb-8">
            <div className="flex items-center justify-between gap-4">
              <span className="t-label text-muted-foreground">Theme</span>
              <ThemeSwitch />
            </div>
            <ButtonLink href="/demo" size="lg" className="w-full" onClick={() => setOpen(false)}>
              Open the live demo
            </ButtonLink>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
