#!/usr/bin/env node
// Converts materials/digests/<YYYY-MM-DD>/<lang>.md (+ cover.jpg) into the typed
// content collection: src/content/issues/<YYYY-MM-DD>/<lang>.md (frontmatter only).
// Usage: npm run import            (all dates)
//        npm run import -- 2026-11-08
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'materials', 'digests');
const DEST = join(ROOT, 'src', 'content', 'issues');
const LANGS = ['es', 'ru', 'en', 'pt'];
const require = createRequire(import.meta.url);
const UI = Object.fromEntries(LANGS.map((l) => [l, require(`../src/i18n/${l}.json`)]));
const norm = (x) => x.trim().toLowerCase();

// Issue-level metadata (the markdown sources carry none). Edit when adding an issue.
const META = {
  default: { countries: ['paraguay'], topics: ['construccion'] },
  // '2026-12-01': { countries: ['paraguay', 'brasil'], topics: ['energia'] },
  '2026-12-08': { countries: ['paraguay', 'brasil', 'chile', 'colombia'], topics: ['construccion', 'energia', 'politica'] },
};

// Regional issues (n.º 3+) may group items under "## Paraguay" / "## Región" headings (localized, see
// ui.issue.blocks) and tag each item with a line "Etiquetas: Brasil · energía · política" (localized names
// from ui.countries / ui.topics[*].name, separated by "·" or ","), placed right before the "Fuente:" line.

const CONCLUSION_LABEL =
  /^(Qué significa para Paraguay|Что это значит для Парагвая|What it means for Paraguay|O que isso significa para o Paraguai):\s*/;
const SOURCE_LABEL = /^(Fuente|Источник|Source|Fonte):\s*<?(\S+?)>?\s*$/;

function sourceName(url) {
  const u = new URL(url);
  const h = u.hostname.replace(/^www\./, '');
  const names = {
    'infonegocios.com.py': 'InfoNegocios',
    'foco.lanacion.com.py': 'Revista FOCO',
    'revistafoco.com.py': 'Revista FOCO',
    'abc.com.py': 'ABC Color',
    'ultimahora.com': 'Última Hora',
    'lanacion.com.py': 'La Nación',
    'revistaceopy.com': 'Revista CEO',
    'latribuna.com.py': 'La Tribuna',
    'mopc.gov.py': 'MOPC',
    'mades.gov.py': 'MADES',
    'forbes.com.py': 'Forbes Paraguay',
    'camacol.co': 'Camacol',
    'energiafutura.cl': 'Energía Futura',
    'energiaestrategica.com': 'Energía Estratégica',
    'pv-magazine-latam.com': 'pv magazine Latam',
  };
  if (h === 'gov.br') {
    if (u.pathname.includes('/aneel/')) return 'ANEEL';
    if (u.pathname.includes('/mme/')) return 'Ministério de Minas e Energia';
  }
  if (names[h]) return names[h];
  if (h.endsWith('linkedin.com')) {
    if (u.pathname.includes('raicesrealestatepy')) return 'LinkedIn · Raíces Real Estate';
    if (u.pathname.includes('paraguay-green-building-council')) return 'LinkedIn · Paraguay Green Building Council';
    return 'LinkedIn';
  }
  return h;
}

function parse(text, file, locale) {
  const ui = UI[locale];
  const blockByName = Object.fromEntries(Object.entries(ui.issue.blocks).map(([k, v]) => [norm(v), k]));
  const countryByName = Object.fromEntries(Object.entries(ui.countries).map(([k, v]) => [norm(v), k]));
  const topicByName = Object.fromEntries(Object.entries(ui.topics).map(([k, v]) => [norm(v.name), k]));
  const TAGS_LABEL = new RegExp(`^${ui.issue.tagsLabel}:\\s*(.+)$`);
  let block;
  const blocks = text.replace(/\r\n/g, '\n').trim().split(/\n{2,}/);
  const title = blocks[0].replace(/^#\s+/, '').trim();
  const issue = Number((title.match(/(\d+)\s*$/) || [])[1]);
  if (!issue) throw new Error(`${file}: cannot read issue number from title "${title}"`);
  const rest = blocks.slice(1).filter((b) => !/^\*.*\*$/.test(b) && !/^!\[cover\]/.test(b));
  const lead = rest.shift();
  const items = [];
  let conclusion = '';
  let sourcesUrls = [];
  for (const b of rest) {
    if (b.startsWith('▪️')) {
      const lines = b.split('\n');
      const itemTitle = lines[0].replace(/^▪️\s*/, '').trim();
      const m = lines[lines.length - 1].match(SOURCE_LABEL);
      if (!m) throw new Error(`${file}: item "${itemTitle}" has no source line`);
      const sourceUrl = m[2];
      let bodyLines = lines.slice(1, -1);
      const item = { title: itemTitle, body: '', sourceUrl, sourceName: sourceName(sourceUrl) };
      const tm = bodyLines.length && bodyLines[bodyLines.length - 1].match(TAGS_LABEL);
      if (tm) {
        bodyLines = bodyLines.slice(0, -1);
        const countries = [], topics = [];
        for (const name of tm[1].split(/\s*[·,]\s*/).filter(Boolean)) {
          if (countryByName[norm(name)]) countries.push(countryByName[norm(name)]);
          else if (topicByName[norm(name)]) topics.push(topicByName[norm(name)]);
          else throw new Error(`${file}: item "${itemTitle}": unknown tag "${name}"`);
        }
        if (countries.length) item.countries = countries;
        if (topics.length) item.topics = topics;
      }
      item.body = bodyLines.join(' ').trim();
      if (block) item.block = block;
      items.push(item);
    } else if (CONCLUSION_LABEL.test(b)) {
      conclusion = b.replace(CONCLUSION_LABEL, '').trim();
      conclusion = conclusion.charAt(0).toUpperCase() + conclusion.slice(1); // label is shown separately as a heading
    } else if (/^## /.test(b) && blockByName[norm(b.replace(/^##\s+/, ''))]) {
      block = blockByName[norm(b.replace(/^##\s+/, ''))];
    } else if (b.startsWith('## ')) {
      sourcesUrls = [...b.matchAll(/<(https?:[^>]+)>/g)].map((x) => x[1]);
    } else if (/^- </.test(b)) {
      sourcesUrls = [...b.matchAll(/<(https?:[^>]+)>/g)].map((x) => x[1]);
    }
  }
  if (items.length < 5 || items.length > 6) console.warn(`! ${file}: expected 5–6 items, got ${items.length}`);
  if (!conclusion) throw new Error(`${file}: conclusion not found`);
  const a = items.map((i) => i.sourceUrl).join('|');
  if (sourcesUrls.length && a !== sourcesUrls.join('|')) console.warn(`! ${file}: sources list differs from item sources`);
  return { title, issue, lead, conclusion, items };
}

const only = process.argv[2];
const dates = readdirSync(SRC).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && (!only || d === only));
for (const date of dates) {
  const outDir = join(DEST, date);
  mkdirSync(outDir, { recursive: true });
  if (existsSync(join(SRC, date, 'cover.jpg'))) copyFileSync(join(SRC, date, 'cover.jpg'), join(outDir, 'cover.jpg'));
  const meta = META[date] ?? META.default;
  for (const locale of LANGS) {
    const file = join(SRC, date, `${locale}.md`);
    if (!existsSync(file)) continue;
    const p = parse(readFileSync(file, 'utf8'), file, locale);
    const fm = {
      title: p.title,
      issue: p.issue,
      pubDate: date,
      locale,
      translationKey: date,
      cover: './cover.jpg',
      countries: meta.countries,
      topics: meta.topics,
      lead: p.lead,
      conclusion: p.conclusion,
      items: p.items,
    };
    // JSON is valid YAML: keeps quotes/unicode exact without a YAML dependency.
    const yaml = Object.entries(fm)
      .map(([k, v]) => `${k}: ${JSON.stringify(v, null, k === 'items' ? 2 : 0).replace(/\n/g, '\n  ').replace(/^/, '')}`)
      .join('\n');
    writeFileSync(join(outDir, `${locale}.md`), `---\n${yaml}\n---\n`);
    console.log(`wrote src/content/issues/${date}/${locale}.md (${p.items.length} items)`);
  }
}
