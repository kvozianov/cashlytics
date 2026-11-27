import type { Metadata, Viewport } from 'next'
import { Host_Grotesk, Martian_Mono } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { InViewObserver } from '@/components/motion/in-view-observer'
import './globals.css'

const sans = Host_Grotesk({
  subsets: ['latin'],
  variable: '--font-host',
  display: 'swap',
})

const mono = Martian_Mono({
  subsets: ['latin'],
  variable: '--font-martian',
  axes: ['wdth'],
  display: 'swap',
})

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Cashlytics — Manage · Plan · Learn',
  description:
    'A concept prototype for managing income and expenses, estimating tax as you earn and finding the weak spots in your money strategy. Live demo in your browser, fictional data, no sign-up.',
  openGraph: {
    siteName: 'Cashlytics',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfbfa' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0b' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} bg-background`} suppressHydrationWarning>
      <head>
        {/* Starts the first-screen entrance on the second frame, without waiting for hydration. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var b=function(){document.documentElement.setAttribute('data-boot','')};requestAnimationFrame(function(){requestAnimationFrame(b)});setTimeout(b,150)})()",
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <InViewObserver />
        </ThemeProvider>
      </body>
    </html>
  )
}
