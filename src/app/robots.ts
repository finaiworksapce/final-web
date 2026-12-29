import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://finaiworkspace.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/varlik',
          '/varlik/',
          '/haberler/',
          '/kap-haberleri',
          '/about',
        ],
        disallow: [
          '/api/',
          '/dashboard/',
          '/onboarding/',
          '/reset-password/',
          '/3d-login-dev/',
          '/font-demo/',
          '/logo-showcase/',
          '/logos/',
        ],
      },
      // Yapay Zeka Arama Motorları (GEO / AI-SEO İzinleri)
      {
        userAgent: ['GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended'],
        allow: [
          '/',
          '/varlik',
          '/varlik/',
          '/haberler/',
          '/kap-haberleri',
          '/llms.txt',
        ],
        disallow: [
          '/api/',
          '/dashboard/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
