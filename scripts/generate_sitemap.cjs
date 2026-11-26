const fs = require('fs');

const langs = ['en', 'de', 'fr', 'zh', 'it', 'es', 'ar'];
const slugs = [
  'luxor-aswan',
  'luxor-hurghada',
  'luxor-marsa-alam',
  'aswan-marsa-alam',
  'luxor-cairo',
  'aswan-airport',
  'luxor-airport',
  'hurghada-airport',
  'hurghada-luxor-day-trip',
  'luxor-over-day-tour',
  'aswan-over-day-tour',
  'luxor-aswan-temple-route',
  'luxor-hot-air-balloon'
];

const domain = 'https://www.submarinatrips.com';
const today = '2026-11-19';

let urls = [];

// 1. Homepages (7)
for (const lang of langs) {
  urls.push({
    loc: `${domain}/${lang}`,
    priority: '1.0',
    changefreq: 'daily',
    alternates: langs.map(l => ({ lang: l, href: `${domain}/${l}` })).concat([{ lang: 'x-default', href: `${domain}/en` }])
  });
}

// 2. Excursion pages (13 * 7 = 91)
for (const slug of slugs) {
  for (const lang of langs) {
    urls.push({
      loc: `${domain}/${lang}/trips/${slug}`,
      priority: '0.9',
      changefreq: 'weekly',
      alternates: langs.map(l => ({ lang: l, href: `${domain}/${l}/trips/${slug}` })).concat([{ lang: 'x-default', href: `${domain}/en/trips/${slug}` }])
    });
  }
}

console.log('Total URLs:', urls.length);

let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
xml += '        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';

for (const u of urls) {
  xml += '  <url>\n';
  xml += `    <loc>${u.loc}</loc>\n`;
  for (const alt of u.alternates) {
    xml += `    <xhtml:link rel="alternate" hreflang="${alt.lang}" href="${alt.href}"/>\n`;
  }
  xml += `    <lastmod>${today}</lastmod>\n`;
  xml += `    <changefreq>${u.changefreq}</changefreq>\n`;
  xml += `    <priority>${u.priority}</priority>\n`;
  xml += '  </url>\n';
}

xml += '</urlset>\n';

fs.writeFileSync('public/sitemap.xml', xml, 'utf8');
console.log('Successfully generated public/sitemap.xml with 98 URLs!');
