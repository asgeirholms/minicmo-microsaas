import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false, // these two stop Next.js from writing in AGENTS.md
  experimental: { agentUpgrade: false },
  // The image export reads these files while running, so every host must get them.
  outputFileTracingIncludes: { '/**': ['./brands/**/*', './public/sample/*'] },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' }, // sign-in links must not leak. Not 'no-referrer': forms then fail before the scripts are ready
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
  ],
}

export default config
