/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  images: {
    domains: ['api.kupmax.pl', 'kupmax.pl'],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60,
  },
  // __dirname is not available in ESM; compute equivalent when needed
  outputFileTracingRoot: typeof __dirname !== 'undefined' ? __dirname : process.cwd(),
  eslint: {
    // Wycisz ESLint podczas builda
    ignoreDuringBuilds: true,
  },
  env: {
    WORDPRESS_GRAPHQL_ENDPOINT: 'https://api.kupmax.pl/graphql',
    NEXT_PUBLIC_HOMEPAGE: process.env.NEXT_PUBLIC_HOMEPAGE || '',
  },
  // Optymalizacje dla Vercel
  compress: true,
  poweredByHeader: false,
  generateEtags: true,
  // Turbopack for Vercel
  turbopack: {},
  webpack: (config) => {
    // Re-enable minification with latest Next/SWC
    if (config.optimization) {
      config.optimization.minimize = true;
    }
    return config;
  },
  sassOptions: {
    quietDeps: true,
    silenceDeprecations: ['import'],
    additionalData: `@use "styles/settings/__settings" as *;`,
    logger: {
      warn: function(message) {
        // Ignoruj ostrzeżenia Sass
      },
    },
  },
  // Security headers & aggressive caching
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live https://js.stripe.com https://unpkg.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com",
              "img-src 'self' data: https: blob: https://*.tile.openstreetmap.org https://unpkg.com",
              "font-src 'self' https://fonts.gstatic.com",
              "connect-src 'self' https://api.kupmax.pl https://vercel.live https://api.stripe.com https://nominatim.openstreetmap.org https://overpass-api.de",
              "media-src 'self' http: https:",
              "frame-src 'self' https://js.stripe.com https://hooks.stripe.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
            ].join('; '),
          },
        ],
      },
      // Aggressive caching for static assets
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/models/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/videos/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;