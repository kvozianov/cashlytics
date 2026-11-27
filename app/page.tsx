import type { Metadata } from "next"
import { FieldLabels } from "@/components/field"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { landingFacts } from "@/components/landing/facts"
import { LandingField } from "@/components/landing/landing-field"
import { SmoothScroll } from "@/components/motion/smooth-scroll"
import { Closing } from "@/components/sections/closing"
import { Handoff } from "@/components/sections/handoff"
import { Hero } from "@/components/sections/hero"
import { KineticBand } from "@/components/sections/kinetic-band"
import { Personas } from "@/components/sections/personas"
import { PricingPreview } from "@/components/sections/pricing-preview"
import { Reality } from "@/components/sections/reality"
import { Research } from "@/components/sections/research"
import { Story } from "@/components/sections/story"

export const metadata: Metadata = {
  title: "Cashlytics — Manage · Plan · Learn",
  description:
    "A concept prototype for managing income and expenses, estimating tax as you earn and finding the weak spots in your money strategy. Live demo in your browser, fictional data, no sign-up.",
}

export default function HomePage() {
  const facts = landingFacts()
  return (
    <LandingField>
      <SmoothScroll />
      <Header />
      <main id="main" className="relative z-10">
        <Hero />
        <Story facts={facts} />
        <KineticBand />
        <Handoff facts={facts} />
        {/* the reading stretch sits on paper; the field carries on behind it */}
        <div data-landing="reading" className="border-b border-border bg-background">
          <Personas />
          <Research />
          <Reality />
          <PricingPreview />
        </div>
        <Closing />
        <FieldLabels />
      </main>
      <Footer fieldAnchor className="z-10" />
    </LandingField>
  )
}
