import type { NextConfig } from 'next'

const config: NextConfig = {
  // The image export reads these files while running, so every host must get them.
  outputFileTracingIncludes: { '/api/**': ['./brand/**/*', './public/sample/*'] },
}

export default config
