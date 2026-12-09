import type { MetadataRoute } from 'next';
import { BASE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE_URL}/claude-ai`, changeFrequency: 'weekly', priority: 1 },
    { url: `${BASE_URL}/claude-code`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/terminos`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${BASE_URL}/privacidad`, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
