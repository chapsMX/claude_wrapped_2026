import type { MetadataRoute } from 'next';
import { BASE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${BASE_URL}/`, changeFrequency: 'weekly', priority: 1 }];
}
