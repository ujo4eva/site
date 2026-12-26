import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getSections } from '../lib/sections';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL('https://ujo4eva.fyi');
  const [sections, posts] = await Promise.all([
    getSections(),
    getCollection('blog', ({ data }) => !data.draft),
  ]);

  const entries: { loc: string; lastmod?: string }[] = [
    { loc: new URL('/', origin).toString() },
    ...sections.map((section) => ({
      loc: new URL(section.href, origin).toString(),
    })),
    ...posts.map((post) => ({
      loc: new URL(`/blog/${post.id}/`, origin).toString(),
      lastmod: post.data.date.toISOString().slice(0, 10),
    })),
  ];

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((entry) =>
      entry.lastmod
        ? `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${entry.lastmod}</lastmod></url>`
        : `  <url><loc>${escapeXml(entry.loc)}</loc></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
