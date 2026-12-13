import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import siteSettings from '../content/site.json';
import { sortNewest } from '../lib/format';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://thekhbr.top');
  const posts = sortNewest(await getCollection('blog')).slice(0, 30);
  const categories = await getCollection('categories');

  const items = posts.map((post) => {
    const link = new URL(`/blog/${post.id}/`, base).toString();
    const itemCategories = post.data.categories
      .map((id) => categories.find((category) => category.id === id)?.data.title)
      .filter((title): title is string => Boolean(title));

    return `
      <item>
        <title>${escapeXml(post.data.title)}</title>
        <link>${escapeXml(link)}</link>
        <guid isPermaLink="true">${escapeXml(link)}</guid>
        <description>${escapeXml(post.data.description)}</description>
        <pubDate>${post.data.pubDate.toUTCString()}</pubDate>
        ${itemCategories.map((category) => `<category>${escapeXml(category)}</category>`).join('\n')}
      </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(siteSettings.siteName)} — المدونة</title>
    <link>${escapeXml(base.toString())}</link>
    <description>${escapeXml(siteSettings.description)}</description>
    <language>ar</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
