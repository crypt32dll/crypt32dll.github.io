import path from 'node:path'
import { fileURLToPath } from 'node:url'
import createNextIntlPlugin from 'next-intl/plugin'
import type { NextConfig } from 'next'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

/**
 * Static export for GitHub Pages (crypt32dll.github.io).
 * No Node server, no Payload runtime, no API routes.
 */
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  // Cursor browser / tooling often hits 127.0.0.1 while `next dev` serves localhost.
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  images: {
    unoptimized: true,
    localPatterns: [
      { pathname: '/images/**' },
      { pathname: '/favicon.png' },
      { pathname: '/logo.png' },
      { pathname: '/apple-touch-icon.png' },
      { pathname: '/og.png' },
    ],
  },
  experimental: {
    optimizePackageImports: [
      '@phosphor-icons/react',
      'three',
      '@react-three/fiber',
      '@react-three/drei',
      '@react-three/postprocessing',
      'gsap',
      'lenis',
    ],
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withNextIntl(nextConfig)
