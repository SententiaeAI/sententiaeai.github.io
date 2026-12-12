// Génère le HTML statique de chaque langue à partir de l'objet `translations` d'index.html.
//   index.html     -> français (source, mis à jour en place)
//   en/index.html  -> anglais
// Usage : node tools/prerender.mjs   (aussi exécuté par le déploiement GitHub Pages)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://sententiae.ai';
// Identifiant JSON-LD de la plateforme : le même que sur artifici.ai, pour que les deux sites décrivent la même entité.
const PLATFORM_ID = 'https://artifici.ai/#platform';
const ARTIFICI_URL = 'https://artifici.ai/';
const PAGES = {
  fr: { file: 'index.html', url: `${SITE}/`, locale: 'fr_CA' },
  en: { file: 'en/index.html', url: `${SITE}/en/`, locale: 'en_CA' },
};

const source = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const m = source.match(/const translations = (\{[\s\S]*?\n {4}\});/);
if (!m) throw new Error('Objet translations introuvable dans index.html');
const translations = new Function(`return ${m[1]};`)();

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => escText(s).replace(/"/g, '&quot;');
const plain = (html) => html.replace(/<[^>]+>/g, '');

function fillElements(html, attr, t, fn) {
  const re = new RegExp(`(<(\\w+)\\b[^>]*\\b${attr}="(\\w+)"[^>]*>)([\\s\\S]*?)(</\\2>)`, 'g');
  return html.replace(re, (all, open, tag, key, _inner, close) => {
    if (!(key in t)) throw new Error(`Clé manquante : ${key}`);
    return open + fn(t[key]) + close;
  });
}

function setAttrOn(html, marker, name, t) {
  const re = new RegExp(`<[^>]*\\b${marker}="(\\w+)"[^>]*>`, 'g');
  return html.replace(re, (tag, key) => {
    const value = escAttr(t[key]);
    const attrRe = new RegExp(`(\\s${name}=")[^"]*(")`);
    return attrRe.test(tag) ? tag.replace(attrRe, `$1${value}$2`) : tag.replace(/^<(\w+)/, `<$1 ${name}="${value}"`);
  });
}

function seoBlock(lang, t) {
  const page = PAGES[lang];
  const other = lang === 'fr' ? 'en' : 'fr';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', '@id': `${ARTIFICI_URL}#organization`,
        name: 'Artifici', legalName: t.legal_name, alternateName: 'Artifici.ai', url: ARTIFICI_URL,
      },
      {
        '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'Sententiae.ai',
        inLanguage: ['fr', 'en'], publisher: { '@id': `${ARTIFICI_URL}#organization` },
      },
      {
        '@type': 'SoftwareApplication', '@id': `${SITE}/#sententiae`, name: 'Sententiae',
        url: `${SITE}/`, description: t.hero_p1, applicationCategory: 'BusinessApplication',
        creator: { '@id': `${ARTIFICI_URL}#organization` },
        publisher: { '@id': `${ARTIFICI_URL}#organization` },
      },
      {
        '@type': 'SoftwareApplication', '@id': PLATFORM_ID, name: t.platform_name,
        url: t.platform_url, applicationCategory: 'BusinessApplication',
        publisher: { '@id': `${ARTIFICI_URL}#organization` },
      },
      {
        '@type': 'WebPage', '@id': `${page.url}#webpage`, url: page.url, name: t.page_title,
        description: t.page_desc, inLanguage: lang, isPartOf: { '@id': `${SITE}/#website` },
        about: { '@id': `${SITE}/#sententiae` }, mentions: { '@id': PLATFORM_ID },
      },
    ],
  };
  const ld = JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c').replace(/\n/g, '\n  ');
  return [
    `<link rel="canonical" href="${page.url}" />`,
    `<link rel="alternate" hreflang="fr" href="${PAGES.fr.url}" />`,
    `<link rel="alternate" hreflang="en" href="${PAGES.en.url}" />`,
    `<link rel="alternate" hreflang="x-default" href="${PAGES.fr.url}" />`,
    `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />`,
    `<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />`,
    `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />`,
    `<link rel="manifest" href="/site.webmanifest" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Sententiae.ai" />`,
    `<meta property="og:title" content="${escAttr(t.page_title)}" />`,
    `<meta property="og:description" content="${escAttr(t.page_desc)}" />`,
    `<meta property="og:url" content="${page.url}" />`,
    `<meta property="og:locale" content="${page.locale}" />`,
    `<meta property="og:locale:alternate" content="${PAGES[other].locale}" />`,
    `<meta property="og:image" content="${SITE}/android-chrome-512x512.png" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escAttr(t.page_title)}" />`,
    `<meta name="twitter:description" content="${escAttr(t.page_desc)}" />`,
    `<script type="application/ld+json">\n  ${ld}\n  </script>`,
  ].map((l) => `  ${l}`).join('\n');
}

function render(lang) {
  const t = translations[lang];
  let html = source;
  html = html.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`);
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escText(t.page_title)}</title>`);
  html = html.replace(/(<meta name="description"\s+content=")[^"]*(")/, `$1${escAttr(t.page_desc)}$2`);
  html = html.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, `<!-- seo:start -->\n${seoBlock(lang, t)}\n  <!-- seo:end -->`);
  html = fillElements(html, 'data-i18n', t, escText);
  html = fillElements(html, 'data-i18n-html', t, (v) => v);
  html = setAttrOn(html, 'data-i18n-href', 'href', t);
  html = setAttrOn(html, 'data-i18n-aria', 'aria-label', t);
  for (const l of ['fr', 'en']) {
    const active = l === lang;
    html = html.replace(new RegExp(`(<a id="lang-${l}"[^>]*?)\\s*(aria-current="page")?\\s*class="[^"]*"`),
      `$1 ${active ? 'aria-current="page" ' : ''}class="px-2 py-1 rounded-md${active ? ' bg-primary-500 text-white' : ''}"`);
  }
  // Garde-fou : le nom de code interne ne doit jamais être visible (il n'est toléré que dans l'URL de la plateforme).
  if (/argumently/i.test(plain(html.replace(/<script[\s\S]*?<\/script>/g, '')))) {
    throw new Error('« Argumently » apparaît dans le texte de la page');
  }
  return html;
}

for (const lang of Object.keys(PAGES)) {
  const out = path.join(ROOT, PAGES[lang].file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, render(lang));
  console.log(`${PAGES[lang].file} (${lang})`);
}
