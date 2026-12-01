#!/usr/bin/env node
// Converts materials/digests/<YYYY-MM-DD>/<lang>.md (+ cover.jpg) into the typed
// content collection: src/content/issues/<YYYY-MM-DD>/<lang>.md (frontmatter only).
// Usage: npm run import            (all dates)
//        npm run import -- 2026-11-08
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'materials', 'digests');
const DEST = join(ROOT, 'src', 'content', 'issues');
const LANGS = ['es', 'ru', 'en', 'pt'];

// Issue-level metadata (the markdown sources carry none). Edit when adding an issue.
const META = {
  default: { countries: ['paraguay'], topics: ['construccion'] },
  // '2026-12-01': { countries: ['paraguay', 'brasil'], topics: ['energia'] },
};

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
  };
  if (names[h]) return names[h];
  if (h.endsWith('linkedin.com')) {
    if (u.pathname.includes('raicesrealestatepy')) return 'LinkedIn · Raíces Real Estate';
    if (u.pathname.includes('paraguay-green-building-council')) return 'LinkedIn · Paraguay Green Building Council';
    return 'LinkedIn';
  }
  return h;
}

function parse(text, file) {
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
      items.push({ title: itemTitle, body: lines.slice(1, -1).join(' ').trim(), sourceUrl, sourceName: sourceName(sourceUrl) });
    } else if (CONCLUSION_LABEL.test(b)) {
      conclusion = b.replace(CONCLUSION_LABEL, '').trim();
      conclusion = conclusion.charAt(0).toUpperCase() + conclusion.slice(1); // label is shown separately as a heading
    } else if (b.startsWith('## ')) {
      sourcesUrls = [...b.matchAll(/<(https?:[^>]+)>/g)].map((x) => x[1]);
    } else if (/^- </.test(b)) {
      sourcesUrls = [...b.matchAll(/<(https?:[^>]+)>/g)].map((x) => x[1]);
    }
  }
  if (items.length !== 5) console.warn(`! ${file}: expected 5 items, got ${items.length}`);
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
    const p = parse(readFileSync(file, 'utf8'), file);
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
