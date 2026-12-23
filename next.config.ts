import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  // The image export reads these files while running, so every host must get them.
  outputFileTracingIncludes: { '/**': ['./brand/**/*', './public/sample/*'] },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'no-referrer' }, // sign-in links must not leak to other sites
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
  ],
}

export default config
