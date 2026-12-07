import type { LocalizedString } from './types'

export const homepage = {
  hero: {
    brand: 'Fabian Schultz-Fademrecht',
    headline: {
      de: 'Frontend & Solution Architect.',
      en: 'Frontend & Solution Architect.',
    } satisfies LocalizedString,
    subline: {
      de: 'API-first Frontends, Structured Content und composable Systeme.',
      en: 'API-first frontends, structured content, and composable systems.',
    } satisfies LocalizedString,
    primaryCta: {
      de: 'Case Studies öffnen',
      en: 'Open case studies',
    } satisfies LocalizedString,
    secondaryCta: {
      de: 'LinkedIn',
      en: 'LinkedIn',
    } satisfies LocalizedString,
  },
  manifesto: {
    de: 'Ich entkopple Systeme bewusst.',
    en: 'I decouple systems on purpose.',
  } satisfies LocalizedString,
  metrics: [
    {
      value: 15,
      suffix: '+',
      label: { de: 'Jahre Software', en: 'Years in software' },
    },
    {
      value: 40,
      suffix: '+',
      label: { de: 'Produktfrontends', en: 'Product frontends' },
    },
  ],
  skillsTitle: {
    de: 'Capability Stack',
    en: 'Capability stack',
  } satisfies LocalizedString,
  skillsIntro: {
    de: 'Disziplinen, die Frontends zu Plattformen machen.',
    en: 'Disciplines that turn frontends into platforms.',
  } satisfies LocalizedString,
  skills: [
    {
      title: { de: 'Composable Architecture', en: 'Composable Architecture' },
      body: {
        de: 'Frontend, CMS, Commerce und Auth entkoppeln. Systeme reden über APIs, nicht über implizite Abhängigkeiten.',
        en: 'Decouple frontend, CMS, commerce, and auth. Systems talk through APIs, not implicit dependencies.',
      },
    },
    {
      title: { de: 'Structured Content & CMS', en: 'Structured Content & CMS' },
      body: {
        de: 'Content wie Daten modellieren: Payload CMS, Sanity, Storyblok. Typisierte Schemas, Page Builder und Mehrkanal-Ausspielung.',
        en: 'Model content like data: Payload CMS, Sanity, Storyblok. Typed schemas, page builders, and multi-channel delivery.',
      },
    },
    {
      title: { de: 'SEO & GEO', en: 'SEO & GEO' },
      body: {
        de: 'Technisches SEO, strukturierte Daten (JSON-LD), Sitemaps und Generative Engine Optimization. Inhalte so aufbereiten, dass Menschen und KI-Systeme sie finden und zitieren.',
        en: 'Technical SEO, structured data (JSON-LD), sitemaps, and Generative Engine Optimization. Content structured so people and AI systems can find and cite it.',
      },
    },
    {
      title: { de: 'Frontend Performance', en: 'Frontend Performance' },
      body: {
        de: 'Core Web Vitals, Streaming, Caching und Bundle-Disziplin als feste Architektur-Constraints.',
        en: 'Core Web Vitals, streaming, caching, and bundle discipline as fixed architectural constraints.',
      },
    },
    {
      title: { de: 'Motion & 3D', en: 'Motion & 3D' },
      body: {
        de: 'Gezielte Motion und WebGL mit Three.js / React Three Fiber. Präsenz ohne Ballast, inkl. prefers-reduced-motion.',
        en: 'Intentional motion and WebGL with Three.js / React Three Fiber. Presence without bloat, including prefers-reduced-motion.',
      },
    },
    {
      title: { de: 'Modern Stack', en: 'Modern Stack' },
      body: {
        de: 'TypeScript, Next.js, React, Vue, Nuxt, Tailwind, Zod, Auth, CI und Deploy auf Vercel oder GitHub Pages. Tech-Freedom statt Vendor-Lock-in.',
        en: 'TypeScript, Next.js, React, Vue, Nuxt, Tailwind, Zod, auth, CI, and deploy on Vercel or GitHub Pages. Tech freedom over vendor lock-in.',
      },
    },
  ],
  workTitle: {
    de: 'Selected Systems',
    en: 'Selected systems',
  } satisfies LocalizedString,
  workIntro: {
    de: 'Vier Case Studies zu Commerce, Content, Platform und Performance.',
    en: 'Four case studies across commerce, content, platform, and performance.',
  } satisfies LocalizedString,
  workCta: {
    de: 'Alle Projekte',
    en: 'All projects',
  } satisfies LocalizedString,
  aboutTeaser: {
    title: {
      de: 'Über mich',
      en: 'About',
    } satisfies LocalizedString,
    body: {
      de: 'Fachinformatiker Anwendungsentwicklung. Fokus: skalierbare Web- und Datenanwendungen mit modernem Frontend.',
      en: 'Certified application developer. Focus: scalable web and data applications with a modern frontend.',
    } satisfies LocalizedString,
    cta: {
      de: 'Mehr erfahren',
      en: 'Learn more',
    } satisfies LocalizedString,
  },
}

const aboutSkillTree = [
  {
    label: { de: 'AI', en: 'AI' } satisfies LocalizedString,
    items: ['Cursor', 'MCP', 'Agent Skills'],
  },
  {
    label: { de: 'Sprachen & Runtime', en: 'Languages & runtime' } satisfies LocalizedString,
    items: ['TypeScript', 'JavaScript', 'Node.js'],
  },
  {
    label: { de: 'UI Frameworks', en: 'UI frameworks' } satisfies LocalizedString,
    items: ['React', 'Next.js', 'Vue.js', 'Nuxt', 'TanStack', 'Vite', 'PWA'],
  },
  {
    label: { de: 'Design & Motion', en: 'Design & motion' } satisfies LocalizedString,
    items: [
      'CSS',
      'Tailwind CSS',
      'Styled Components',
      'Sass',
      'Storybook',
      'Three.js',
      'GSAP',
      'Figma',
    ],
  },
  {
    label: { de: 'CMS & Content', en: 'CMS & content' } satisfies LocalizedString,
    items: ['Payload CMS', 'Sanity', 'GROQ', 'Storyblok', 'GraphQL'],
  },
  {
    label: { de: 'Contracts & i18n', en: 'Contracts & i18n' } satisfies LocalizedString,
    items: ['Zod', 'Swagger', 'next-intl', 'i18n'],
  },
  {
    label: { de: 'Data & Auth', en: 'Data & auth' } satisfies LocalizedString,
    items: ['Neon', 'Auth0', 'Keycloak', 'Auth.js', 'NextAuth.js'],
  },
  {
    label: { de: 'Discoverability', en: 'Discoverability' } satisfies LocalizedString,
    items: ['SEO', 'GEO', 'JSON-LD', 'Core Web Vitals'],
  },
  {
    label: { de: 'Quality & Tooling', en: 'Quality & tooling' } satisfies LocalizedString,
    items: ['Sentry', 'Snyk', 'Playwright', 'Vitest', 'Biome', 'ESLint', 'tslog'],
  },
  {
    label: { de: 'Delivery', en: 'Delivery' } satisfies LocalizedString,
    items: [
      'Vercel',
      'Cloudflare',
      'Shopify',
      'Docker',
      'pnpm',
      'npm',
      'GitHub Actions',
      'GitLab CI',
      'GitHub',
      'GitLab',
      'GitHub Pages',
      'Jamstack',
    ],
  },
  {
    label: { de: 'Architecture', en: 'Architecture' } satisfies LocalizedString,
    items: ['Composable Architecture', 'Frontend Performance'],
  },
] as const

export const aboutPage = {
  title: { de: 'Über mich', en: 'About' } satisfies LocalizedString,
  metaTitle: {
    de: 'Über mich: Frontend & Solution Architect',
    en: 'About: Frontend & Solution Architect',
  } satisfies LocalizedString,
  intro: {
    de: 'Ich schneide Schnittstellen, Content-Modelle und Delivery so, dass Teams unabhängig liefern.',
    en: 'I cut interfaces, content models, and delivery so teams ship on their own.',
  } satisfies LocalizedString,
  timelineTitle: {
    de: 'Werdegang',
    en: 'Career',
  } satisfies LocalizedString,
  timeline: [
    {
      period: '2015 bis heute',
      title: {
        de: 'Senior Frontend Developer | Frontend Architect | Solution Architect',
        en: 'Senior Frontend Developer | Frontend Architect | Solution Architect',
      },
      body: {
        de: 'Architektur und Umsetzung skalierbarer Frontends, Headless-Integrationen und Content-Plattformen. Von Discovery bis Production-Hardening, inzwischen als Solution Architect.',
        en: 'Architecture and delivery of scalable frontends, headless integrations, and content platforms. From discovery to production hardening, now as Solution Architect.',
      },
    },
    {
      period: '2014',
      title: { de: 'Frontend Developer', en: 'Frontend Developer' },
      org: 'Pixelgenau Consulting GmbH',
      body: {
        de: 'Frontend-Umsetzung und UI-Entwicklung in Kundenprojekten.',
        en: 'Frontend implementation and UI development on client projects.',
      },
    },
    {
      period: '2012 bis 2014',
      title: { de: 'Junior Developer', en: 'Junior Developer' },
      org: 'EOL Intermedia GmbH',
      body: {
        de: 'Einstieg in professionelle Webentwicklung und produktnahe Frontend-Arbeit.',
        en: 'Entry into professional web development and product-facing frontend work.',
      },
    },
  ],
  educationTitle: {
    de: 'Ausbildung',
    en: 'Education',
  } satisfies LocalizedString,
  education: [
    {
      period: '2009 bis 2012',
      title: {
        de: 'Fachinformatiker Anwendungsentwicklung',
        en: 'IT Specialist, Application Development',
      },
      org: 'Hochtaunusschule Oberursel',
    },
    {
      period: '2006 bis 2009',
      title: {
        de: 'Assistent Informatik (Wirtschaftsinformatik)',
        en: 'IT Assistant (Business Informatics)',
      },
      org: 'Kaufmännische Schule des Wetteraukreises, Bad Nauheim',
    },
  ],
  stackTitle: {
    de: 'Technologie',
    en: 'Technology',
  } satisfies LocalizedString,
  skillTreeTitle: {
    de: 'Skill Tree',
    en: 'Skill tree',
  } satisfies LocalizedString,
  skillTreeRoot: {
    de: 'Composable Frontend Architecture',
    en: 'Composable frontend architecture',
  } satisfies LocalizedString,
  skillTree: aboutSkillTree,
  /** Flat list for JSON-LD / reduced marquee — same skills as the tree. */
  stack: aboutSkillTree.flatMap((branch) => [...branch.items]),
  /** Short strip for the infinite marquee — full stack lives in the skill tree. */
  marqueeStack: [
    'Next.js',
    'React',
    'TypeScript',
    'Vue.js',
    'Nuxt',
    'Payload CMS',
    'Sanity',
    'Storyblok',
    'Tailwind CSS',
    'Three.js',
    'GSAP',
    'Zod',
    'Auth0',
    'Vercel',
    'SEO',
    'GEO',
    'Composable Architecture',
    'Cursor',
  ] as const,
  languagesTitle: {
    de: 'Sprachen',
    en: 'Languages',
  } satisfies LocalizedString,
  languages: [
    { name: { de: 'Deutsch', en: 'German' }, level: 'C2' },
    { name: { de: 'Englisch', en: 'English' }, level: 'B1–B2' },
  ],
}

export const workPage = {
  title: { de: 'Projektarchiv', en: 'Project archive' } satisfies LocalizedString,
  metaTitle: {
    de: 'Projektarchiv: alle Case Studies',
    en: 'Project archive: all case studies',
  } satisfies LocalizedString,
  intro: {
    de: 'Alle Case Studies, als Liste.',
    en: 'All case studies, as a list.',
  } satisfies LocalizedString,
}

export const legal = {
  impressum: {
    title: { de: 'Impressum', en: 'Legal notice' },
    body: {
      de: `Angaben gemäß § 5 TMG

Fabian Schultz-Fademrecht
Deutschland

Kontakt über LinkedIn:
https://www.linkedin.com/in/fabian-schultz-fademrecht-2223162a0/

Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
Fabian Schultz-Fademrecht`,
      en: `Information according to German Telemedia Act (TMG)

Fabian Schultz-Fademrecht
Germany

Contact via LinkedIn:
https://www.linkedin.com/in/fabian-schultz-fademrecht-2223162a0/

Responsible for content
Fabian Schultz-Fademrecht`,
    },
  },
  datenschutz: {
    title: { de: 'Datenschutz', en: 'Privacy policy' },
    body: {
      de: `Verantwortlicher
Fabian Schultz-Fademrecht
Kontakt: LinkedIn (siehe Impressum)

Allgemeines
Diese Website ist ein persönliches Portfolio. Es werden nur die für Betrieb und Sicherheit technisch notwendigen Daten verarbeitet.

Hosting
Beim Aufruf der Seite verarbeitet der Hosting-Anbieter automatisch Server-Logfiles (u. a. IP-Adresse, Zeitpunkt, User-Agent). Rechtsgrundlage: berechtigtes Interesse an sicherem Betrieb (Art. 6 Abs. 1 lit. f DSGVO).

Cookies & Tracking
Es werden keine Marketing-Cookies oder Analyse-Tracker eingesetzt.

Deine Rechte
Du hast Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und Datenübertragbarkeit sowie Beschwerde bei einer Aufsichtsbehörde.

Stand: 2026`,
      en: `Controller
Fabian Schultz-Fademrecht
Contact: LinkedIn (see legal notice)

General
This site is a personal portfolio. Only data required for operation and security is processed.

Hosting
When you visit the site, the hosting provider processes server log files (including IP address, timestamp, user agent). Legal basis: legitimate interest in secure operation.

Cookies & tracking
No marketing cookies or analytics trackers are used.

Your rights
You have rights of access, rectification, erasure, restriction, objection, data portability, and complaint to a supervisory authority.

Last updated: 2026`,
    },
  },
}
