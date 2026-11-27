import { DashLink, SectionHeading } from "@/components/system"

const real = [
  "This website",
  "The demo, running entirely in your browser",
  "The rule engines behind it: categories, tax estimate, health score, forecast",
  "Their tests, in the open-source repository",
]

const notReal = [
  "No backend, no bank connection, no accounts",
  "No customers and no users",
  "All data is fictional and generated in your browser",
  "Tax figures are illustrative and follow no country’s law",
  "Pricing is planned; nothing is on sale",
  "An AI assistant is planned; nothing in the demo uses AI",
]

function List({ title, items, id }: { title: string; items: string[]; id: string }) {
  return (
    <div className="col-span-full sm:col-span-4 lg:col-span-6">
      <h3 id={id} className="t-label border-b border-border-strong pb-3 text-foreground">
        {title}
      </h3>
      <ul aria-labelledby={id}>
        {items.map((item) => (
          <li key={item} className="t-body flex gap-3 border-b border-border py-3.5">
            <span aria-hidden="true" className="mt-[0.72em] h-[2px] w-4 shrink-0 bg-foreground" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** An honest ledger of what exists today and what does not. */
export function Reality() {
  return (
    <section aria-labelledby="reality-title">
      <div className="mx-auto w-full max-w-[1440px] px-page pb-section">
        <SectionHeading
          id="reality-title"
          index={8}
          eyebrow="Real and not"
          note="Concept prototype"
          title="What is real,"
          titleFaint="and what is not."
        />
        <div data-animate="" className="reveal mt-14 grid grid-cols-4 gap-x-4 gap-y-12 sm:mt-16 sm:grid-cols-8 sm:gap-x-6 lg:mt-20 lg:grid-cols-12">
          <List id="real-title" title="Real" items={real} />
          <List id="not-real-title" title="Not real" items={notReal} />
          <div className="col-span-full">
            <DashLink href="/about">Read the project story</DashLink>
          </div>
        </div>
      </div>
    </section>
  )
}
