import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/auth/login', '/auth/sign-up'],
      disallow: ['/dashboard/', '/onboarding/', '/shared/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
