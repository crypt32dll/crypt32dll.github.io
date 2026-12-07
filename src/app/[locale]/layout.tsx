import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Script from 'next/script'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'
import { ClientChrome } from '@/components/experience/ClientChrome'
import { PageTransition } from '@/components/experience/PageTransition'
import { AudioOptInNotice } from '@/components/layout/AudioOptInNotice'
import { LocalePreferenceSync } from '@/components/layout/LocalePreferenceSync'
import { MotionPerformanceNotice } from '@/components/layout/MotionPerformanceNotice'
import { PreferencesProvider } from '@/components/layout/PreferencesProvider'
import { ServiceWorkerRegister } from '@/components/layout/ServiceWorkerRegister'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { PersonJsonLd } from '@/components/seo/PersonJsonLd'
import { localeStaticParams } from '@/i18n/params'
import { type Locale, routing } from '@/i18n/routing'
import { fontVariables } from '@/lib/fonts'
import { preferencesBootstrapScript } from '@/lib/preferences'
import '../globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://crypt32dll.github.io'),
  title: {
    default: 'Fabian Schultz-Fademrecht — Frontend Architect',
    template: '%s · Fabian Schultz-Fademrecht',
  },
  description:
    'Senior Frontend Developer & Frontend Architect. Composable architectures, structured content, Next.js, Payload CMS.',
  icons: {
    icon: [{ url: '/favicon.png', type: 'image/png', sizes: '64x64' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  verification: {
    google: 'X8faXOtKHppt-hBYr2X_aCgG2y-lbpAR25fo2FI_Xy0',
  },
}

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return localeStaticParams()
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: paramLocale } = await params

  if (!hasLocale(routing.locales, paramLocale)) {
    notFound()
  }

  const locale = (await getLocale()) as Locale
  const messages = await getMessages()

  return (
    <html
      lang={locale}
      className={fontVariables}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <Script
          id="preferences-bootstrap"
          strategy="beforeInteractive"
          // Prevent theme/motion flash before hydration.
          dangerouslySetInnerHTML={{ __html: preferencesBootstrapScript }}
        />
        <NextIntlClientProvider messages={messages}>
          <PreferencesProvider>
            <LocalePreferenceSync locale={locale} />
            <PersonJsonLd />
            <PageTransition />
            <ClientChrome />
            <MotionPerformanceNotice />
            <AudioOptInNotice />
            <div className="flex min-h-dvh flex-col" data-app-shell>
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-on"
              >
                Skip to content
              </a>
              <SiteHeader locale={locale} />
              <main id="main" className="flex-1">
                {children}
              </main>
              <SiteFooter locale={locale} />
            </div>
            <ServiceWorkerRegister />
          </PreferencesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
