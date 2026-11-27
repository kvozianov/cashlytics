import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { ButtonLink, DashLink, PageHero } from "@/components/system"

export const metadata: Metadata = {
  title: "Page not found | Cashlytics",
}

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="min-h-[72vh]">
        <PageHero
          id="not-found-title"
          eyebrow="Not found"
          index="404"
          title={["This page is not", <span key="f" className="text-faint">in the prototype.</span>]}
          lead="The link may be old, or the page was never built. The live demo and the rest of the site are one click away."
        >
          <ButtonLink href="/demo" size="lg">
            Open the live demo
          </ButtonLink>
          <DashLink href="/">Back to the home page</DashLink>
        </PageHero>
      </main>
      <Footer />
    </>
  )
}
