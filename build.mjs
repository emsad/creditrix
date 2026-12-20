// Build di creditrix.it: unisce layout comune e pagine, genera sitemap. Nessuna dipendenza.
// Uso: node build.mjs  →  crea la cartella dist/ pronta da caricare su Hostinger.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';

const ROOT = dirname(new URL(import.meta.url).pathname);
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'dist');
const site = JSON.parse(readFileSync(join(SRC, 'site.json'), 'utf8'));
/* Sezione inglese /en/: elenco strumenti in src/en.json, pagine in src/pages/en/ con "lang": "en" nel meta */
const EN = JSON.parse(readFileSync(join(SRC, 'en.json'), 'utf8'));
const isEn = p => p.lang === 'en';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function walk(dir) {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// ---------- pagine ----------
const pages = walk(join(SRC, 'pages')).filter(f => f.endsWith('.html')).map(file => {
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
  if (!m) throw new Error('Meta mancante in ' + file);
  const meta = JSON.parse(m[1]);
  const rel = relative(join(SRC, 'pages'), file).replace(/\\/g, '/');
  const url = rel === 'index.html' ? '/' : rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
  return { lang: 'it', ...meta, url, out: rel, body: raw.slice(m[0].length) };
});
/* Pagine tolte da Google (flag "noindex" in site.json, più l'hub /sorteggi/): noindex,follow e fuori da sitemap e llms.txt.
   Restano raggiungibili dagli utenti da hub, menu e ricerca interna. */
const NOINDEX = new Set([...site.calculators.filter(c => c.noindex).map(c => c.url), '/sorteggi/']);
for (const p of pages) if (NOINDEX.has(p.url)) p.index = false;
/* Coppie di lingua per hreflang: la pagina inglese indica in "alt" l'URL della pagina italiana equivalente */
const ALT = {};
for (const p of pages) if (p.alt) { ALT[p.url] = { it: p.alt, en: p.url }; ALT[p.alt] = { it: p.alt, en: p.url }; }
function hreflang(p) {
  const a = ALT[p.url]; if (!a) return '';
  return `<link rel="alternate" hreflang="it" href="${site.url}${a.it}">\n<link rel="alternate" hreflang="en" href="${site.url}${a.en}">\n<link rel="alternate" hreflang="x-default" href="${site.url}${a.en}">`;
}

// ---------- parti comuni ----------
const LOGO = `<svg viewBox="0 0 96 96" aria-hidden="true"><rect class="lt" width="96" height="96" rx="22" fill="#2438ff"/><path class="lm" fill="#fff" d="M51.47 34.54A24.5 24.5 0 1 0 48.32 65.32L88.14 25.5H68.35L38.42 55.42A10.5 10.5 0 1 1 41.05 44.95Z"/><path fill="#ffd23f" d="M70.45 51.05L89.9 70.5H70.1L60.55 60.95Z"/></svg>`;
const FIND = (cls, ph) => `<div class="${cls}" data-find><input type="search" placeholder="${ph}" aria-label="Cerca un calcolatore" autocomplete="off"><ul hidden></ul></div>`;
const MAIN_NAV = ['fisco', 'lavoro', 'risparmio', 'auto', 'date'];
function headerEn(p) {
  const nav = EN.tools.map(c => `<a href="${c.url}"${p.url === c.url ? ' aria-current="page"' : ''}>${c.short}</a>`).join('');
  const it = ALT[p.url] ? ALT[p.url].it : '/';
  const hot = EN.tools[0];
  const groups = EN_GROUPS().map(g => {
    const items = g.k.map(k => EN.tools.find(c => c.key === k)), open = items.some(c => c.url === p.url);
    return `<details class="macc"${open ? ' open' : ''}><summary><span class="mic">${g.ic}</span><span class="mtx"><b>${g.t}</b><small>${items.length} calculators</small></span><i aria-hidden="true"></i></summary><ul class="mrich">${items.map(c => `<li><a href="${c.url}"${p.url === c.url ? ' aria-current="page"' : ''}><span class="mri">${IC[c.ic] || ''}</span><span><b>${c.name}</b><small>${c.desc}</small></span><i aria-hidden="true">→</i></a></li>`).join('')}</ul></details>`;
  }).join('');
  const mob = `<div class="mnav" id="mnav" hidden><div class="mnav-in">
${FIND('find mfind', 'What do you want to calculate?')}
<a class="mhot" href="${hot.url}"><span class="badge">Most used</span><b>${hot.name}</b><small>${hot.desc}</small><span class="go">${hot.cta}<i aria-hidden="true">→</i></span></a>
<div class="maccs">${groups}</div>
<a class="mall" href="/en/">All calculators<i aria-hidden="true">→</i></a>
<p class="mfoot"><a class="lsw-m" href="${it}" hreflang="it" lang="it"><svg viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ce2b37"/></svg>Italiano</a><a href="/en/privacy/">Privacy</a></p>
</div></div>`;
  return `<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><div class="wrap">
<a class="logo" href="/en/" aria-label="creditrix.it, home">${LOGO}creditrix</a>
<nav class="nav" id="nav" aria-label="Main">${nav}</nav>
${p.url === '/en/' ? '' : FIND('find', 'Search a calculator')}
<a class="lsw" href="${it}" hreflang="it" lang="it" title="Versione italiana"><svg viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ce2b37"/></svg>IT</a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="Open menu"><span></span><span></span><span></span></button>
</div></header>
${mob}`;
}
function header(p) {
  if (isEn(p)) return headerEn(p);
  const C = k => site.categories.find(c => c.key === k);
  const nav = MAIN_NAV.map(k => C(k)).map(c =>
    `<a href="${c.url}"${p.section === c.key ? ' aria-current="page"' : ''}>${c.name}</a>`).join('');
  const more = site.categories.filter(c => !MAIN_NAV.includes(c.key));
  const moreOn = more.some(c => c.key === p.section);
  const drop = `<div class="ndrop"><button type="button" class="ndrop-b" aria-expanded="false"${moreOn ? ' aria-current="page"' : ''}>Altri strumenti<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="ndrop-p">${more.map(c => {
    const g = catOf(c.key);
    return `<a href="${c.url}"><span class="nd-ic">${g ? g.ic : ''}</span><span><b>${c.long}</b><small>${catItems(c.key).length} strumenti</small></span></a>`;
  }).join('')}<a class="nd-all" href="/calcolatori/">Tutti gli strumenti<i aria-hidden="true">→</i></a></div></div>`;
  return `<a class="skip" href="#main">Vai al contenuto</a>
<header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="creditrix.it, home">${LOGO}creditrix</a>
<nav class="nav" id="nav" aria-label="Principale">${nav}${drop}</nav>
${p.url === '/' ? '' : FIND('find', 'Cerca uno strumento')}
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="Apri il menu"><span></span><span></span><span></span></button>
</div></header>
${mobileNav(p)}`;
}
/* Menu mobile: ricerca, il più usato e 9 aree a fisarmonica (chiuse), così resta corto */
function mobileNav(p) {
  const hot = site.calculators.find(c => c.key === 'forfettario');
  const groups = site.categories.map(cat => {
    const items = catItems(cat.key), g = catOf(cat.key);
    if (!items.length) return '';
    const open = items.some(c => c.url === p.url) || p.section === cat.key;
    return `<details class="macc"${open ? ' open' : ''}><summary><span class="mic">${g ? g.ic : ''}</span><span class="mtx"><b>${cat.long}</b><small>${items.length} strumenti</small></span><i aria-hidden="true"></i></summary><ul>${items.map(c => `<li><a href="${c.url}"${p.url === c.url ? ' aria-current="page"' : ''}>${c.short}</a></li>`).join('')}<li class="macc-all"><a href="${cat.url}">Tutta la sezione →</a></li></ul></details>`;
  }).join('');
  return `<div class="mnav" id="mnav" hidden><div class="mnav-in">
${FIND('find mfind', 'Cosa vuoi calcolare?')}
<a class="mhot" href="${hot.url}"><span class="badge">Il più usato</span><b>${hot.name}</b><small>${hot.desc}</small><span class="go">${hot.cta}<i aria-hidden="true">→</i></span></a>
<div class="maccs">${groups}</div>
<a class="mall" href="/calcolatori/">Tutti gli strumenti<i aria-hidden="true">→</i></a>
<p class="mfoot"><a href="/metodologia/">Metodologia e fonti</a><a href="/contatti/">Contatti</a></p>
</div></div>`;
}

function footerEn(p) {
  const it = ALT[p.url] ? ALT[p.url].it : '/';
  return `<footer class="ftr"><div class="wrap">
<div class="top">
<div class="brand"><a class="logo" href="/en/">${LOGO}creditrix</a><p>Free calculators for money, tax and everyday maths. Every formula checked against official sources, and every calculation runs in your browser.</p></div>
<div><h2>Calculators</h2><ul>${EN.tools.map(c => `<li><a href="${c.url}">${c.name}</a></li>`).join('')}</ul></div>
<div><h2>About</h2><ul><li><a href="/en/">All calculators</a></li><li><a href="/en/privacy/">Privacy and cookies</a></li><li><a href="mailto:${site.email}">Contact</a></li><li><a href="${it}" hreflang="it" lang="it">Versione italiana</a></li></ul></div>
</div>
<div class="id"><p>© ${site.year} ${site.owner} · VAT IT${site.vat} · <a href="mailto:${site.email}">${site.email}</a></p><p>Results are estimates for information only and are not financial, tax or legal advice.</p><p>Created with ❤️ in Brescia by <a href="https://fabiofregoni.com/">Fabio Fregoni</a></p></div>
</div></footer>`;
}
function footer(p) {
  if (p && isEn(p)) return footerEn(p);
  const cats = `<div class="ftr-cats"><h2>Strumenti</h2><ul>${site.categories.map(c => `<li><a href="${c.url}">${c.long}</a></li>`).join('')}</ul></div>`;
  return `<footer class="ftr"><div class="wrap">
<div class="top">
<div class="brand"><a class="logo" href="/">${LOGO}creditrix</a><p>Oltre 60 calcolatori e strumenti gratuiti per fisco, lavoro, soldi e tutti i giorni, con formule verificate su fonti ufficiali.</p></div>
${cats}
<div><h2>Il sito</h2><ul><li><a href="/calcolatori/">Tutti gli strumenti</a></li><li><a href="/metodologia/">Metodologia e fonti</a></li><li><a href="/incorpora/">Calcolatori per il tuo sito</a></li><li><a href="/contatti/">Contatti</a></li></ul></div>
<div><h2>Legale</h2><ul><li><a href="/note-legali/">Note legali</a></li><li><a href="/privacy/">Privacy</a></li><li><a href="/cookie/">Cookie</a></li></ul></div>
</div>
<div class="id"><p>© ${site.year} ${site.owner} · P.IVA ${site.vat} · <a href="mailto:${site.email}">${site.email}</a></p><p>Risultati indicativi, non costituiscono consulenza fiscale o legale.</p><p>Created with ❤️ in Brescia by <a href="https://fabiofregoni.com/">Fabio Fregoni</a></p></div>
</div></footer>`;
}

// ---------- dati strutturati ----------
function schema(p) {
  const graph = [];
  const abs = u => site.url + u;
  if (p.crumbs) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [['Home', isEn(p) ? '/en/' : '/'], ...p.crumbs].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(u) }))
    });
  }
  if (p.app) {
    graph.push({
      '@type': 'WebApplication', name: p.app, url: abs(p.url), applicationCategory: p.appCat || 'FinanceApplication',
      operatingSystem: 'Any', inLanguage: isEn(p) ? 'en' : 'it-IT', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: isEn(p) ? 'USD' : 'EUR' },
      dateModified: p.updated, author: { '@type': 'Person', name: site.owner, url: site.url + (isEn(p) ? '/en/' : '/metodologia/') }
    });
  }
  const faqs = [...p.body.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>\s*<div>([\s\S]*?)<\/div>\s*<\/details>/g)];
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({ '@type': 'Question', name: strip(f[1]), acceptedAnswer: { '@type': 'Answer', text: strip(f[2]) } }))
    });
  }
  if (p.url === '/en/') graph.push({ '@type': 'WebSite', name: 'creditrix.it', url: site.url + '/en/', inLanguage: 'en' });
  if (p.url === '/') graph.push({ '@type': 'WebSite', name: 'creditrix.it', url: site.url + '/', inLanguage: 'it-IT' }, { '@type': 'Organization', name: 'creditrix.it', url: site.url + '/', logo: site.url + '/icon-512.png', email: 'info@creditrix.it', founder: { '@type': 'Person', name: site.owner } });
  return graph.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>` : '';
}

function crumbs(p) {
  if (!p.crumbs) return '';
  const items = [['Home', isEn(p) ? '/en/' : '/'], ...p.crumbs];
  return `<nav class="crumb" aria-label="${isEn(p) ? 'Breadcrumb' : 'Percorso'}"><ol>${items.map(([n, u], i) =>
    i === items.length - 1 ? `<li aria-current="page">${n}</li>` : `<li><a href="${u}">${n}</a></li>`).join('')}</ol></nav>`;
}

// ---------- sezioni riutilizzabili nel corpo ----------
const fmtDate = (d, en) => new Date(d + 'T12:00:00').toLocaleDateString(en ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
const catName = k => site.categories.find(c => c.key === k).name;
function tile(c) {
  const ex = c.ex ? `<div class="ex">${c.ex}</div>` : '';
  return c.live ? `<a class="tile" href="${c.url}"><span class="cat">${catName(c.cat)}</span><b>${c.name}</b><span>${c.desc}</span>${ex}</a>`
    : `<div class="tile soon"><span class="cat">${catName(c.cat)}</span><b>${c.name}</b><span>${c.desc}</span></div>`;
}
function grid(keys) {
  return `<div class="grid">${keys.map(k => {
    const c = site.calculators.find(x => x.key === k);
    if (!c) throw new Error('Calcolatore sconosciuto ' + k);
    return tile(c);
  }).join('')}</div>`;
}

// ---------- icone animate per la home ----------
const IC = {
  mora: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="16"/><path d="M24 4v2"/><path class="a-spin" d="M24 24v-10"/><path d="M24 24h6"/></svg>`,
  iva: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path class="a-slash" d="M34 12 14 36"/><circle class="a-pop" cx="15" cy="15" r="5"/><circle class="a-pop a-d2" cx="33" cy="33" r="5"/></svg>`,
  stipendio: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><rect x="6" y="14" width="36" height="24" rx="5"/><path d="M6 21h36"/><g class="a-rise"><circle cx="34" cy="30" r="3" fill="currentColor" stroke="none"/></g><path class="a-slide" d="M12 8h22" stroke-linecap="round"/></svg>`,
  forfettario: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6h18l8 8v28H12z"/><path d="M30 6v8h8"/><path class="a-write" d="M18 24h14M18 31h10"/></svg>`,
  percentuale: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><circle cx="24" cy="24" r="16"/><path class="a-spin" d="M24 24V8a16 16 0 0 1 15.2 11z" fill="currentColor" stroke="none"/></svg>`,
  fattura: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h28v36l-5-3-5 3-4-3-4 3-5-3-5 3z"/><path d="M17 16h14M17 23h14"/><path class="a-pop" d="M24 29v6"/></svg>`,
  giorni: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="10" width="34" height="31" rx="5"/><path d="M7 19h34M16 6v8M32 6v8"/><rect class="a-tick" x="14" y="25" width="6" height="6" rx="1.5" fill="currentColor" stroke="none"/></svg>`,
  tfr: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40h32"/><path class="a-grow" d="M14 34V24"/><path class="a-grow a-d2" d="M24 34V16"/><path class="a-grow" style="animation-delay:.6s" d="M34 34V10"/></svg>`,
  interessi: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 38c10 0 14-4 20-12s10-14 16-16"/><path class="a-draw" d="M34 10h8v8"/></svg>`,
  piva: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 8v32M16 40h16"/><path class="a-write" d="M10 14h28"/><path d="M10 14 5 26h10zM38 14l-5 12h10z"/></svg>`,
  legali: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6v36M14 42h20"/><path d="M8 16h32"/><path d="M8 16 4 28h8zM40 16l-4 12h8z"/><circle class="a-pop" cx="24" cy="10" r="2"/></svg>`,
  lavorativi: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="10" width="36" height="32" rx="4"/><path d="M6 19h36M16 6v8M32 6v8"/><path class="a-write" d="m16 30 5 5 11-11"/></svg>`,
  acconto: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="10" width="34" height="31" rx="4"/><path d="M7 19h34M16 6v8M32 6v8"/><path class="a-pop" d="M17 33l14-9M18 25h.01M30 33h.01"/></svg>`,
  contributi: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6 8 13v10c0 9 7 16 16 19 9-3 16-10 16-19V13z"/><path class="a-pop" d="M17 24l5 5 9-10"/></svg>`,
  colf: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22 24 8l18 14"/><path d="M11 19v21h26V19"/><path class="a-pop" d="M24 36s-7-4.5-7-9a3.5 3.5 0 0 1 7-1 3.5 3.5 0 0 1 7 1c0 4.5-7 9-7 9z"/></svg>`,
  cf: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="38" height="28" rx="5"/><circle cx="16" cy="22" r="4"/><path d="M10 32c1.5-3 3.5-4 6-4s4.5 1 6 4"/><path class="a-pop" d="M27 20h10M27 26h10M27 32h6"/></svg>`,
  cfinv: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="38" height="28" rx="5"/><path d="M11 20h16M11 26h10"/><circle class="a-pop" cx="33" cy="28" r="5"/><path class="a-pop" d="m37 32 4 4"/></svg>`,
  mutuo: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22 24 8l18 14"/><path d="M11 19v21h26V19"/><path class="a-pop" d="M20 34h8M24 24v10M20 27.5a4 3.5 0 0 1 8 0"/></svg>`,
  isee: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="13" r="5"/><circle cx="33" cy="15" r="4"/><path d="M7 38v-6a10 10 0 0 1 20 0v6M27 38v-5a7 7 0 0 1 14 0v5"/><path class="a-pop" d="M17 26v6"/></svg>`,
  prestito: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="13" width="36" height="22" rx="4"/><path d="M6 20h36"/><path class="a-pop" d="M13 28h8"/></svg>`,
  termini: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="10" width="34" height="31" rx="4"/><path d="M7 19h34M16 6v8M32 6v8"/><path class="a-pop" d="m18 30 4 4 8-8"/></svg>`,
  cu: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 7v34M14 41h20M10 13h28"/><path d="m10 13-6 14a6 6 0 0 0 12 0zM38 13l-6 14a6 6 0 0 0 12 0z"/><path class="a-pop" d="M24 7v4"/></svg>`,
  frazioni: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 24h28"/><path d="M20 8h6v10M20 18h10"/><path class="a-pop" d="M19 31a5 5 0 0 1 10 1c0 4-10 6-10 9h10"/></svg>`,
  danno: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 42s-15-9-15-21a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 12-15 21-15 21z"/><path class="a-pop" d="M24 20v12M18 26h12"/></svg>`,
  auu: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="13" r="5"/><circle cx="33" cy="17" r="4"/><path d="M8 40v-8a9 9 0 0 1 18 0v8M27 40v-6a6 6 0 0 1 12 0v6"/><path class="a-pop" d="M40 6v8M36 10h8"/></svg>`,
  pasqua: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6c-8 0-14 12-14 21a14 14 0 0 0 28 0C38 18 32 6 24 6z"/><path class="a-write" d="M11 26l6-4 7 4 7-4 6 4"/></svg>`,
  carnevale: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18c6-2 12-2 18 2 6-4 12-4 18-2-1 10-6 16-12 16-3 0-5-2-6-4-1 2-3 4-6 4-6 0-11-6-12-16z"/><path class="a-pop" d="M15 24h4M29 24h4"/></svg>`,
  mq: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="12" width="32" height="26" rx="2"/><path d="M8 25h14v13M22 12v7"/><path class="a-write" d="M30 6h10v4"/></svg>`,
  carb: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 40V10a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v30M6 40h28M14 14h12v8H14z"/><path class="a-pop" d="M30 20h4a3 3 0 0 1 3 3v9a2 2 0 0 0 4 0V18l-5-5"/></svg>`,
  registro: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22 24 9l16 13v17H8z"/><path d="M19 39V28h10v11"/><path class="a-pop" d="M33 6v6M30 9h6"/></svg>`,
  pnetta: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="14" r="6"/><path d="M12 40c0-8 5-13 12-13s12 5 12 13"/><path class="a-pop" d="M34 30l4 4 6-8"/></svg>`,
  bmi: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 34a16 16 0 0 1 32 0"/><path class="a-pop" d="M24 34l7-9"/><circle cx="24" cy="34" r="2"/><path d="M8 40h32"/></svg>`,
  gravidanza: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="10" width="34" height="31" rx="4"/><path d="M7 19h34M16 6v8M32 6v8"/><path class="a-pop" d="M24 36s-7-4.5-7-9a3.5 3.5 0 0 1 7-1 3.5 3.5 0 0 1 7 1c0 4.5-7 9-7 9z"/></svg>`,
  avvocato: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6v34M14 40h20M10 12h28"/><path class="a-pop" d="M10 12 5 24a5 5 0 0 0 10 0z"/><path class="a-pop a-d2" d="M38 12l-5 12a5 5 0 0 0 10 0z"/></svg>`,
  ritenuta: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="10" width="32" height="28" rx="5"/><path d="M16 20h16"/><path class="a-pop" d="M20 30h8"/><path d="M24 4v6"/></svg>`,
  ravvedimento: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="26" r="16"/><path class="a-write" d="M24 18v8l6 4"/><path d="M18 4h12M24 4v6"/></svg>`,
  irpef: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40h32"/><path d="M12 40V28M22 40V20M32 40V10"/><path class="a-write" d="M10 24 20 16l10 4 8-10"/></svg>`,
  calendario: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="10" width="36" height="32" rx="4"/><path d="M6 19h36M16 6v8M32 6v8"/><circle class="a-pop" cx="30" cy="31" r="3"/></svg>`,
  tredicesima: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="14" width="36" height="22" rx="3"/><circle cx="24" cy="25" r="5"/><path class="a-write" d="M12 8h24"/></svg>`,
  lire: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="24" r="10"/><path d="M14 20v8h6"/><circle cx="33" cy="24" r="10"/><path class="a-write" d="M37 20a5 5 0 1 0 0 8M28 23h6M28 26h6"/></svg>`,
  istat: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40h32"/><path d="M10 34 18 26l6 4 14-14"/><path class="a-write" d="M30 16h8v8"/></svg>`,
  eta: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="20" width="28" height="18" rx="3"/><path d="M10 28c4 3 8-3 14 0s10-3 14 0"/><path class="a-write" d="M18 20v-6M24 20v-6M30 20v-6"/></svg>`,
  mancano: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="26" r="14"/><path d="M24 18v8l5 4"/><path class="a-write" d="M18 6h12"/></svg>`,
  natale: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6 12 24h6l-8 12h28l-8-12h6z"/><path class="a-write" d="M24 36v6"/></svg>`,
  capodanno: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6v8M24 34v8M6 24h8M34 24h8"/><path class="a-write" d="M11 11l6 6M31 31l6 6M37 11l-6 6M17 31l-6 6"/></svg>`,
  festivi: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="10" width="32" height="30" rx="3"/><path d="M8 18h32M16 6v8M32 6v8"/><path class="a-write" d="M24 23l2 4 4 .6-3 3 .8 4.4-3.8-2-3.8 2 .8-4.4-3-3 4-.6z"/></svg>`,
  scorporo: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M10 24h28"/><circle class="a-pop" cx="24" cy="14" r="3" fill="currentColor"/><circle class="a-pop a-d2" cx="24" cy="34" r="3" fill="currentColor"/></svg>`
};/* Icone animate per tutti gli strumenti (48x48, tratto 3, classi animazione a-*) */
const I = d => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
Object.assign(IC, {
  iban: I('<rect x="5" y="12" width="38" height="25" rx="5"/><path d="M5 20h38"/><path d="M11 29h10"/><path class="a-pop" d="m29 29 3 3 6-6"/>'),
  pivacheck: I('<path d="M8 8h22l10 10v22H8z"/><path d="M30 8v10h10"/><path d="M15 22h10M15 28h6"/><path class="a-pop" d="m24 34 4 4 8-8"/>'),
  ore: I('<circle cx="24" cy="25" r="16"/><path d="M20 5h8M24 5v4"/><path class="a-spin" d="M24 25V14"/><path d="M24 25h7"/>'),
  pensione: I('<path d="M8 22 24 9l16 13"/><path d="M12 19v20h24V19"/><path class="a-rise" d="M20 39v-9a4 4 0 0 1 8 0v9"/>'),
  naspi: I('<path d="M6 30c5 0 7-6 12-6s7 6 12 6 7-6 12-6"/><path class="a-slide" d="M6 38c5 0 7-6 12-6s7 6 12 6 7-6 12-6"/><circle class="a-pop" cx="24" cy="12" r="5"/>'),
  imu: I('<path d="M6 22 24 7l18 15"/><path d="M11 18v22h26V18"/><rect class="a-write" x="20" y="27" width="8" height="13" rx="1"/><path d="M33 7v7"/>'),
  passaggio: I('<path d="M9 32V24l4-9h22l4 9v8"/><path d="M6 32h36v5H6z"/><path class="a-slide" d="M17 8h14m-4-4 4 4-4 4"/>'),
  bollo: I('<path d="M9 30V22l4-9h22l4 9v8"/><path d="M6 30h36v6H6z"/><circle class="a-pop" cx="14" cy="24" r="2" fill="currentColor"/><circle class="a-pop a-d2" cx="34" cy="24" r="2" fill="currentColor"/><path d="M14 36v4M34 36v4"/>'),
  superbollo: I('<path d="M4 31c2-6 7-10 14-11l6-6h10l6 8c3 1 4 4 4 9z"/><circle cx="14" cy="33" r="4"/><circle cx="35" cy="33" r="4"/><path class="a-slide" d="M2 16h8M4 22h6"/>'),
  cvkw: I('<path d="M8 34a16 16 0 1 1 32 0"/><path class="a-spin" d="M24 34 32 22"/><circle cx="24" cy="34" r="3" fill="currentColor"/><path d="M12 24l3 2M36 24l-3 2M24 14v4"/>'),
  eurusd: I('<circle cx="18" cy="18" r="12"/><path d="M22 13a6 6 0 1 0 0 10M11 16h8M11 20h8"/><circle class="a-rise" cx="31" cy="31" r="12"/><path class="a-rise" d="M34 26c-1-1-2-1.5-3.5-1.5-2 0-3.5 1-3.5 2.6 0 3.6 7 2 7 5.6 0 1.6-1.5 2.8-3.5 2.8-1.5 0-2.8-.5-3.8-1.5M31 22v2.5M31 35.5V38"/>'),
  valute: I('<circle cx="24" cy="24" r="17"/><path d="M7 24h34M24 7c5 5 7 11 7 17s-2 12-7 17c-5-5-7-11-7-17s2-12 7-17z"/><path class="a-spin" d="M24 2a22 22 0 0 1 18 9"/>'),
  romani: I('<path d="M8 12h32M8 36h32"/><path d="M14 16v16M22 16v16"/><path class="a-write" d="m28 16 5 16 5-16"/>'),
  pollici: I('<rect x="4" y="16" width="40" height="16" rx="3"/><path d="M10 16v6M16 16v4M22 16v6M28 16v4M34 16v6M40 16v4"/><path class="a-slide" d="M10 38h14"/>'),
  ruota: I('<circle cx="24" cy="26" r="16"/><g class="a-spin"><path d="M24 10v32M8 26h32M12.7 14.7l22.6 22.6M35.3 14.7 12.7 37.3"/></g><path d="M20 4h8l-4 6z" fill="currentColor"/>'),
  moneta: I('<g class="a-flip"><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="11"/><path d="M24 18v12M20 22l4-4 4 4"/></g>'),
  dado: I('<g class="a-roll"><rect x="8" y="8" width="32" height="32" rx="7"/><circle cx="17" cy="17" r="2.5" fill="currentColor"/><circle cx="24" cy="24" r="2.5" fill="currentColor"/><circle cx="31" cy="31" r="2.5" fill="currentColor"/></g>'),
  numero: I('<rect x="6" y="10" width="36" height="28" rx="5"/><path d="M17 18v12M14 20l3-2"/><path class="a-write" d="M25 19a4 4 0 0 1 7 2c0 3-7 5-7 9h8"/>'),
  sino: I('<path d="M8 10h22a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H18l-8 6v-6H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z"/><path class="a-pop" d="m13 19 4 4 7-8"/><path d="M38 20h2a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-1v5l-6-5h-9"/>'),
  sorteggio: I('<path d="M10 20h28l-3 20H13z"/><path d="M8 20h32"/><rect class="a-rise" x="17" y="6" width="14" height="10" rx="2"/><path class="a-rise" d="M21 11h6"/>'),
  santa: I('<rect x="7" y="20" width="34" height="20" rx="3"/><path d="M5 14h38v6H5zM24 14v26"/><path class="a-pop" d="M24 14c-4-8-12-6-9 0M24 14c4-8 12-6 9 0"/>'),
  contatore: I('<path d="M8 12h32M8 20h32M8 28h20"/><rect class="a-pop" x="30" y="30" width="12" height="12" rx="3"/><path d="M34 36h4"/>'),
  speciali: I('<circle cx="24" cy="24" r="7"/><path d="M31 24v3a5 5 0 0 0 10 0v-3a17 17 0 1 0-7 13.6"/><circle class="a-pop" cx="24" cy="24" r="2" fill="currentColor"/>'),
  lorem: I('<path d="M8 10h32M8 18h26M8 26h32"/><path class="a-slide" d="M8 34h20"/><path class="a-write" d="M8 42h12"/>'),
  morse: I('<circle class="a-pop" cx="9" cy="24" r="3" fill="currentColor"/><path d="M17 24h10"/><circle class="a-pop a-d2" cx="35" cy="24" r="3" fill="currentColor"/><path d="M41 24h3M6 14h36M6 34h36" stroke-opacity=".35"/>'),
  password: I('<rect x="9" y="21" width="30" height="21" rx="4"/><path d="M15 21v-6a9 9 0 0 1 18 0v6"/><circle class="a-pop" cx="18" cy="31" r="1.6" fill="currentColor"/><circle class="a-pop a-d2" cx="24" cy="31" r="1.6" fill="currentColor"/><circle class="a-pop" style="animation-delay:.6s" cx="30" cy="31" r="1.6" fill="currentColor"/>'),
  webp2jpg: I('<rect x="5" y="9" width="24" height="24" rx="4"/><path d="m9 27 6-7 5 5 3-3 4 5"/><path class="a-slide" d="M32 30h11m-4-4 4 4-4 4"/><path d="M33 9h10v10"/>'),
  png2jpg: I('<rect x="5" y="9" width="24" height="24" rx="4"/><circle cx="13" cy="17" r="2.5"/><path d="m9 29 8-7 8 7"/><path class="a-slide" d="M32 30h11m-4-4 4 4-4 4"/>'),
  imgresize: I('<rect x="6" y="14" width="22" height="22" rx="3"/><path d="m10 32 6-6 4 4 4-4 4 4"/><path class="a-draw" d="M34 6h8v8M42 6 30 18"/>'),
  imgcompress: I('<rect x="8" y="8" width="32" height="32" rx="5"/><path class="a-squeeze" d="M18 4v10h-10M30 4v10h10M18 44V34H8M30 44V34h10"/>'),
  media: I('<path d="M6 34 24 14l18 20"/><path d="M12 34h24"/><path class="a-rise" d="M24 26v8"/><circle class="a-pop" cx="24" cy="10" r="3"/>'),
  proporzioni: I('<rect x="6" y="20" width="14" height="14" rx="2"/><rect class="a-grow" x="26" y="8" width="16" height="26" rx="2"/><path d="M6 40h36"/>'),
  radice: I('<path d="M4 26h6l6 14 8-30h20"/><path class="a-write" d="M28 18h10M28 26h10"/>'),
  cal2026: null,
  tombola: I('<rect x="5" y="10" width="38" height="28" rx="4"/><path d="M5 19h38M5 29h38M17 10v28M30 10v28"/><circle class="a-pop" cx="11" cy="15" r="2" fill="currentColor"/><circle class="a-pop a-d2" cx="23" cy="24" r="2" fill="currentColor"/><circle class="a-pop" style="animation-delay:.6s" cx="36" cy="34" r="2" fill="currentColor"/>'),
  pdfmerge: I('<path d="M6 8h14v18H6zM28 8h14v18H28z"/><path class="a-merge-l" d="M13 26v6h11"/><path class="a-merge-r" d="M35 26v6H24"/><path d="M24 32v10m-4-4 4 4 4-4"/>'),
  pdfsplit: I('<path d="M17 6h14v16H17z"/><path d="M24 22v6"/><path class="a-slide" d="M24 28 12 36v6"/><path class="a-slide a-d2" d="M24 28l12 8v6"/>'),
  pdfcompress: I('<path d="M12 6h18l8 8v28H12z"/><path d="M30 6v8h8"/><path class="a-squeeze" d="M25 18v8m-4-4 4 4 4-4M25 38v-8m-4 4 4-4 4 4"/>'),
  jpgpdf: I('<rect x="4" y="12" width="18" height="18" rx="3"/><path d="m7 27 5-5 7 6"/><path class="a-slide" d="M24 21h6m-3-3 3 3-3 3"/><path d="M33 10h8l4 4v22H33z"/>'),
});
IC.cal2026 = IC.calendario;

function feat(keys, hot) {
  return `<div class="feat">${keys.map(k => {
    const c = site.calculators.find(x => x.key === k);
    if (!c) throw new Error('Calcolatore sconosciuto ' + k);
    return `<a class="fcard${hot && c.key === hot ? ' hot' : ''}" href="${c.url}">${hot && c.key === hot ? '<span class="badge">Il più usato</span>' : ''}<span class="fic">${IC[k] || ''}</span><span class="cat">${catName(c.cat)}</span><b>${c.name}</b><span class="d">${c.desc}</span>${c.ex ? `<span class="ex">${c.ex}</span>` : ''}<span class="go">${c.cta || 'Calcola ora'}<i aria-hidden="true">→</i></span></a>`;
  }).join('')}</div>`;
}
function catList(key) { return toolGrid(catItems(key)); }
function side(p, body) {
  const toc = [...body.matchAll(/<h2 id="([\w-]+)">(.*?)<\/h2>/g)].map(m => `<li><a href="#${m[1]}">${strip(m[2])}</a></li>`).join('');
  if (isEn(p)) {
    const relEn = (p.related || []).map(k => EN.tools.find(x => x.key === k)).filter(Boolean).map(c => `<li><a href="${c.url}">${c.name}</a></li>`).join('');
    return `<aside class="side">${toc ? `<h2>On this page</h2><ul class="toc">${toc}</ul>` : ''}${relEn ? `<h2>Related calculators</h2><ul>${relEn}</ul>` : ''}</aside>`;
  }
  const rel = (p.related || []).map(k => site.calculators.find(x => x.key === k)).filter(c => NOINDEX.has(p.url) || !c.noindex).map(c =>
    c.live ? `<li><a href="${c.url}">${c.name}</a></li>` : `<li><span>${c.name} · in arrivo</span></li>`).join('');
  return `<aside class="side">${toc ? `<h2>In questa pagina</h2><ul class="toc">${toc}</ul>` : ''}${rel ? `<h2>Calcolatori correlati</h2><ul>${rel}</ul>` : ''}</aside>`;
}
const TRUST = `<ul class="trust"><li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>Calcolo nel tuo browser, nessun dato salvato</li><li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>Formule da fonti ufficiali</li><li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Aggiornato ogni anno a gennaio</li></ul>`;
const COPY = `<button class="btn" type="button" id="cp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>Copia risultato</button><button class="btn" type="button" id="sh"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>Copia link</button><button class="btn" type="button" id="pr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>Stampa o PDF</button>`;
const TRUST_EN = TRUST.replace('Calcolo nel tuo browser, nessun dato salvato', 'Runs in your browser, nothing is stored').replace('Formule da fonti ufficiali', 'Formulas from official sources').replace('Aggiornato ogni anno a gennaio', 'Reviewed every January');
const COPY_EN = COPY.replace('Copia risultato', 'Copy result').replace('Copia link', 'Copy link').replace('Stampa o PDF', 'Print or PDF');
/* Schede della home inglese */
function enCards(hot = true) {
  return `<ul class="band-g band-row">${EN.tools.map((c, j) => `<li class="tli"><a class="tcard${hot && j === 0 ? ' top' : ''}" href="${c.url}">${hot && j === 0 ? '<span class="badge">Most used</span>' : ''}<span class="tmain"><span class="tic">${IC[c.ic] || ''}</span><b>${c.name}</b><small>${c.desc}</small></span>${c.ex ? `<span class="tex"><span class="tex-v">${c.ex}</span></span>` : ''}<span class="tgo">${c.cta}<i aria-hidden="true">→</i></span></a></li>`).join('')}</ul>`;
}
/* Home inglese: mappa a raggi con gli strumenti (non le aree) e fasce per gruppo, stesso stile della home italiana */
const EN_GROUPS = () => [
  { id: 'money', t: 'Money and tax', d: 'Grow your savings with compound interest and add or remove UK VAT in one click.', k: ['compound', 'vat'],
    ic: S('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.7 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.2-1.6M12 6.5V8M12 16v1.5"/>') },
  { id: 'everyday', t: 'Maths and dates', d: 'Percentages, discounts, days between dates and business days, with the working shown.', k: ['percentage', 'date'],
    ic: S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>') }
];
const EN_POS = [[250, 150], [950, 150], [980, 610], [220, 610]];
function enhub() {
  const W = 1200, H = 760, cx = 600, cy = 380;
  const list = EN.tools.map((c, i) => {
    const [x, y] = EN_POS[i], mx = (cx + x) / 2, my = (cy + y) / 2, dx = x - cx, dy = y - cy, k = (i % 2 ? .22 : -.22);
    return { c, i, x, y, d: `M${cx} ${cy}Q${Math.round(mx - dy * k)} ${Math.round(my + dx * k)} ${x} ${y}` };
  });
  const lines = list.map(o => `<path id="hp${o.i}" class="hub-p hp${o.i}" d="${o.d}"/><circle class="hub-dot hd${o.i}" r="3.5"><animateMotion dur="${(5.5 + (o.i % 4) * .9).toFixed(1)}s" begin="${(-o.i * .7).toFixed(1)}s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .55 1"><mpath href="#hp${o.i}"/></animateMotion></circle>`).join('');
  const cards = list.map(o => `<a class="hub-k hk${o.i}" href="${o.c.url}" style="left:${(o.x / W * 100).toFixed(2)}%;top:${(o.y / H * 100).toFixed(2)}%"><span class="hub-ic">${IC[o.c.ic] || ''}</span><span><b>${o.c.name}</b><small>${o.c.short === 'VAT calculator' ? 'UK rates 2026' : o.c.ex}</small></span></a>`).join('');
  const hov = list.map(o => `.hub:has(.hk${o.i}:hover) .hp${o.i},.hub:has(.hk${o.i}:focus-visible) .hp${o.i}{stroke:var(--blue);stroke-opacity:1;stroke-width:2}`).join('');
  return `<style>${hov}</style><div class="hub"><svg class="hub-l" viewBox="0 0 ${W} ${H}" aria-hidden="true"><circle class="hub-ring" cx="${cx}" cy="${cy}" r="150"/><circle class="hub-ring r2" cx="${cx}" cy="${cy}" r="205"/>${lines}</svg>
<div class="hub-c"><span class="hub-c-in"><b>What do you need today?</b><small>${EN.tools.length} free calculators, more coming</small></span></div>
${cards}</div>
<div class="hjump-m"><h2>What do you need today?</h2><p class="muted">${EN.tools.length} free calculators. Pick one and start typing.</p><nav class="hjump" aria-label="Calculators">${EN.tools.map(c => `<a href="${c.url}"><span class="hj-ic">${IC[c.ic] || ''}</span><b>${c.name}</b><small>${c.desc}</small><i aria-hidden="true">→</i></a>`).join('')}</nav></div>`;
}
function enCard(c, top) {
  return `<li class="tli"><a class="tcard${top ? ' top' : ''}" href="${c.url}">${top ? '<span class="badge">Most used</span>' : ''}<span class="tmain"><span class="tic">${IC[c.ic] || ''}</span><b>${c.name}</b><small>${c.desc}</small></span>${c.ex ? `<span class="tex"><span class="tex-v">${c.ex}</span></span>` : ''}<span class="tgo">${c.cta}<i aria-hidden="true">→</i></span></a></li>`;
}
function enbands() {
  return EN_GROUPS().map((g, i) => {
    const items = g.k.map(k => EN.tools.find(c => c.key === k));
    return `<section class="band${i % 2 === 0 ? ' band-b' : ''}" id="${g.id}" aria-labelledby="h-${g.id}"><div class="band-in">
<div class="band-h"><span class="band-ic">${g.ic}</span><div class="band-t"><h2 id="h-${g.id}">${g.t}</h2><p>${g.d}</p></div></div>
<ul class="band-g band-row b2">${items.map((c, j) => enCard(c, i === 0 && j === 0)).join('')}</ul>
</div></section>`;
  }).join('\n');
}
function partial(name, args) {
  let h = readFileSync(join(SRC, 'partials', name + '.html'), 'utf8');
  for (const kv of args) { const [k, v] = kv.split('='); h = h.replaceAll('{{' + k + '}}', v); }
  return h;
}
/* Home per categorie: sezioni a tutta larghezza alternate bianco / blu */
const S = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const HOME = [
  { id: 'fisco', t: 'Fisco e partita IVA', d: 'IVA, fatture, forfettario, IRPEF, IMU e ravvedimento. Le regole del 2026 verificate su norme e circolari.', u: '/fisco/',
    ic: S('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/>'),
    k: ['iva', 'scorporo', 'forfettario', 'piva', 'fattura', 'ritenuta', 'avvocato', 'termini', 'cu', 'danno', 'acconto', 'contributi', 'isee', 'irpef', 'ravvedimento', 'imu', 'registro', 'mora', 'pivacheck', 'cf', 'cfinv'] },
  { id: 'lavoro', t: 'Lavoro e pensione', d: 'Dalla busta paga al TFR, fino a NASpI e pensione. Per capire quanto entra davvero.', u: '/lavoro/',
    ic: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/><path d="M3 13h18"/>'),
    k: ['stipendio', 'tfr', 'tredicesima', 'auu', 'colf', 'pensione', 'pnetta', 'naspi', 'ore'] },
  { id: 'risparmio', t: 'Soldi, banca e valute', d: 'Interessi, rivalutazioni ISTAT, cambi aggiornati con i tassi BCE e controllo dell’IBAN.', u: '/risparmio/',
    ic: S('<circle cx="12" cy="12" r="9"/><path d="M15 9.5a3 3 0 0 0-5.5 1.5v2a3 3 0 0 0 5.5 1.5M8 11h5M8 13h5"/>'),
    k: ['mutuo', 'prestito', 'eurusd', 'valute', 'interessi', 'legali', 'istat', 'lire', 'iban'] },
  { id: 'auto', t: 'Auto', d: 'Bollo, superbollo e passaggio di proprietà, con l’esenzione bollo 2027.', u: '/auto/',
    ic: S('<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13" r=".8"/><circle cx="16.5" cy="13" r=".8"/>'),
    k: ['bollo', 'superbollo', 'passaggio', 'carb', 'cvkw'] },
  { id: 'date', t: 'Date e calendari', d: 'Giorni tra due date, giorni lavorativi, festività, ponti e conti alla rovescia.', u: '/date/',
    ic: S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    k: ['giorni', 'lavorativi', 'calendario', 'cal2026', 'festivi', 'pasqua', 'carnevale', 'gravidanza', 'eta', 'mancano', 'natale', 'capodanno'] },
  { id: 'matematica', t: 'Percentuali e matematica', d: 'Percentuali, proporzioni, medie e unità di misura, senza formule da ricordare.', u: '/matematica/',
    ic: S('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
    k: ['percentuale', 'bmi', 'mq', 'frazioni', 'proporzioni', 'media', 'radice', 'romani', 'pollici'] },
  { id: 'pdf', t: 'PDF e immagini', d: 'Unisci, dividi e comprimi PDF, converti e riduci immagini. I file non lasciano il tuo computer.', u: '/pdf-immagini/',
    ic: S('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="m9 17 2.5-3 2 2 1.5-2 2 3"/>'),
    k: ['pdfmerge', 'pdfsplit', 'pdfcompress', 'jpgpdf', 'imgcompress', 'imgresize', 'webp2jpg', 'png2jpg'] },
  { id: 'testo', t: 'Testo e password', d: 'Conta caratteri e parole, copia simboli speciali, genera password sicure.', u: '/testo/',
    ic: S('<path d="M5 6h14M12 6v13M9 19h6"/>'),
    k: ['speciali', 'contatore', 'password', 'lorem', 'morse'] },
  { id: 'sorteggi', t: 'Sorteggi e giochi', d: 'Tombola, ruota della fortuna, dadi e Secret Santa. Estrazioni casuali vere, fatte nel browser.', u: '/sorteggi/',
    ic: S('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
    k: ['ruota', 'tombola', 'santa', 'sorteggio', 'moneta', 'dado', 'numero', 'sino'] }
];
/* Strumenti di una categoria, nell'ordine scelto per la home (il primo è il più usato) */
const catOf = key => HOME.find(g => g.id === key);
function catItems(key) {
  const g = catOf(key), live = site.calculators.filter(c => c.live && c.cat === key);
  const ord = g ? g.k : [];
  return live.sort((x, y) => (ord.indexOf(x.key) + 1 || 99) - (ord.indexOf(y.key) + 1 || 99));
}
/* Card strumento (home, pagine archivio, tutti gli strumenti, 404): la prima di una griglia è "la più usata" */
function toolCard(c, top) {
  return `<li class="tli"><a class="tcard${top ? ' top' : ''}" href="${c.url}">${top ? '<span class="badge">Il più usato</span>' : ''}<span class="tmain"><span class="tic">${IC[c.key] || ''}</span><b>${c.name}</b><small>${c.desc}</small></span>${c.ex ? `<span class="tex"><span class="tex-v">${c.ex}</span></span>` : ''}<span class="tgo">${c.cta || 'Calcola ora'}<i aria-hidden="true">→</i></span></a></li>`;
}
/* Griglia a 4 colonne, card tutte uguali */
function toolGrid(items, hot = true) {
  return `<ul class="band-g band-row">${items.map((c, j) => toolCard(c, hot && j === 0)).join('')}</ul>`;
}
/* Mappa delle aree (desktop): bollo al centro, 9 card collegate da raggi curvi. Su mobile lista. */
const HUB_POS = { fisco: [600, 62], lavoro: [945, 140], risparmio: [1065, 330], auto: [1040, 530], date: [870, 700], matematica: [330, 700], pdf: [150, 525], testo: [130, 325], sorteggi: [255, 140] };
function homehub() {
  const W = 1200, H = 760, cx = 600, cy = 380;
  const list = HOME.map((g, i) => {
    const C = site.categories.find(c => c.key === g.id), n = catItems(g.id).length;
    const [x, y] = HUB_POS[g.id], mx = (cx + x) / 2, my = (cy + y) / 2, dx = x - cx, dy = y - cy;
    const k = (i % 2 ? .22 : -.22), qx = Math.round(mx - dy * k), qy = Math.round(my + dx * k);
    return { g, C, n, i, x, y, d: `M${cx} ${cy}Q${qx} ${qy} ${x} ${y}` };
  });
  const lines = list.map(o => `<path id="hp${o.i}" class="hub-p hp${o.i}" d="${o.d}"/><circle class="hub-dot hd${o.i}" r="3.5"><animateMotion dur="${(5.5 + (o.i % 4) * .9).toFixed(1)}s" begin="${(-o.i * .7).toFixed(1)}s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .55 1"><mpath href="#hp${o.i}"/></animateMotion></circle>`).join('');
  const cards = list.map(o => `<a class="hub-k hk${o.i}" href="${o.C.url}" style="left:${(o.x / W * 100).toFixed(2)}%;top:${(o.y / H * 100).toFixed(2)}%"><span class="hub-ic">${o.g.ic}</span><span><b>${o.C.long}</b><small>${o.n} strumenti</small></span></a>`).join('');
  const hov = list.map(o => `.hub:has(.hk${o.i}:hover) .hp${o.i},.hub:has(.hk${o.i}:focus-visible) .hp${o.i}{stroke:var(--blue);stroke-opacity:1;stroke-width:2}`).join('');
  const total = HOME.reduce((t, g) => t + catItems(g.id).length, 0);
  return `<style>${hov}</style><div class="hub"><svg class="hub-l" viewBox="0 0 ${W} ${H}" aria-hidden="true"><circle class="hub-ring" cx="${cx}" cy="${cy}" r="150"/><circle class="hub-ring r2" cx="${cx}" cy="${cy}" r="205"/>${lines}</svg>
<div class="hub-c"><span class="hub-c-in"><b>Cosa ti serve oggi?</b><small>${total} strumenti gratuiti in ${HOME.length} aree</small></span></div>
${cards}</div>
<div class="hjump-m"><h2>Cosa ti serve oggi?</h2><p class="muted">${total} strumenti gratuiti in ${HOME.length} aree. Scegli da dove partire.</p>${homejump()}</div>`;
}
function homejump() {
  return `<nav class="hjump" aria-label="Aree">${HOME.map(g => {
    const C = site.categories.find(c => c.key === g.id);
    return `<a href="${C.url}"><span class="hj-ic">${g.ic}</span><b>${C.long}</b><small>${catItems(g.id).length} strumenti</small><i aria-hidden="true">→</i></a>`;
  }).join('')}</nav>`;
}
function homesections() {
  return HOME.map((g, i) => {
    const C = site.categories.find(c => c.key === g.id), items = catItems(g.id);
    const row = items.slice(0, 4).map((c, j) => toolCard(c, j === 0)).join('');
    const more = items.length - 4;
    return `<section class="band${i % 2 === 0 ? ' band-b' : ''}" id="${g.id}" aria-labelledby="h-${g.id}"><div class="band-in">
<div class="band-h"><span class="band-ic">${g.ic}</span><div class="band-t"><h2 id="h-${g.id}">${C.long}</h2><p>${g.d}</p></div></div>
<ul class="band-g band-row">${row}</ul>
<a class="band-cta" href="${C.url}"><span class="bc-n">${g.ic}</span><span class="bc-t"><b>Vedi tutti i ${items.length} strumenti della sezione</b><small>${more > 0 ? `Altri ${more} ${more === 1 ? 'strumento' : 'strumenti'} gratuiti oltre a questi, tutti nella stessa pagina` : 'Tutti gli strumenti della sezione in una pagina'}</small></span><span class="bc-go" aria-hidden="true">→</span></a>
</div></section>`;
  }).join('\n');
}
function homecats() {
  return `<div class="cat-cols">${site.categories.map(c => {
    const live = site.calculators.some(k => k.cat === c.key && k.live);
    return `<div><h3>${live ? `<a href="${c.url}">${c.name}</a>` : c.name}</h3><ul>${site.calculators.filter(k => k.cat === c.key).map(k =>
      k.live ? `<li><a href="${k.url}">${k.name}</a></li>` : `<li><span>${k.name}</span></li>`).join('')}</ul></div>`;
  }).join('')}</div>`;
}
/* Box promozionale verso i miei servizi (nessun cookie: solo link con UTM, clic tracciati con Umami).
   Ogni gruppo ha una o più varianti: il JS ne sceglie una a caso a ogni visita e la usa per box, riga nel risultato e avviso dopo "Copia". */
const PROMO = {
  piva: [
    {
      id: 'checkup',
      k: 'Da chi ha fatto questo sito',
      t: 'Hai una partita IVA? Il tuo sito dovrebbe portarti clienti.',
      d: 'Sono Fabio Fregoni, web designer da 18 anni. Creo siti e landing page per professionisti e piccole aziende che vogliono più richieste, non solo una vetrina. Il check-up della tua comunicazione è gratuito.',
      cta: 'Richiedi il check-up gratuito', u: 'https://fabiofregoni.com/analisi-gratuita/',
      alt: 'Scopri i servizi', au: 'https://fabiofregoni.com/servizi/',
      line: 'Lavori in proprio? Scopri gratis come il tuo sito può portarti più clienti',
      toast: 'Hai una partita IVA? Il check-up del tuo sito è gratuito'
    }
  ]
};
const PROMO_TXT = {
  k: 'Da chi ha fatto questo sito', cta: 'Richiedi il check-up gratuito', u: 'https://fabiofregoni.com/analisi-gratuita/', alt: 'Scopri i servizi', au: 'https://fabiofregoni.com/servizi/'
};
PROMO.lavoro = [{ ...PROMO_TXT, id: 'checkup',
  t: 'Stai pensando di metterti in proprio?',
  d: 'Sono Fabio Fregoni, web designer da 18 anni. Aiuto chi parte con una partita IVA a farsi trovare e scegliere online, con un sito che porta richieste vere. Il check-up della tua comunicazione è gratuito.',
  line: 'Pensi di metterti in proprio? Scopri gratis come farti trovare dai clienti',
  toast: 'Ti metti in proprio? Il check-up della tua comunicazione è gratuito' }];
PROMO.tool = [{ ...PROMO_TXT, id: 'checkup',
  t: 'Hai un’attività? Il tuo sito dovrebbe lavorare per te.',
  d: 'Sono Fabio Fregoni, web designer da 18 anni, e ho creato io questi strumenti. Creo siti e landing page per professionisti e piccole aziende che vogliono più richieste, non solo una vetrina. Il check-up della tua comunicazione è gratuito.',
  line: 'Hai un’attività? Scopri gratis come il tuo sito può portarti più clienti',
  toast: 'Hai un’attività? Il check-up del tuo sito è gratuito' }];
/* Su quali pagine compare il box (chiavi di site.json). Esclusi giochi, sorteggi, conti alla rovescia, auto e matematica scolastica. */
const PROMO_ON = {
  piva: ['iva', 'scorporo', 'fattura', 'ritenuta', 'avvocato', 'acconto', 'contributi', 'mora', 'forfettario', 'piva', 'ravvedimento', 'pivacheck', 'irpef', 'legali'],
  lavoro: ['stipendio', 'tfr', 'tredicesima', 'colf', 'naspi', 'pensione'],
  tool: ['iban', 'ore', 'lavorativi', 'percentuale', 'contatore', 'lorem', 'pdfmerge', 'pdfsplit', 'pdfcompress', 'jpgpdf', 'imgcompress', 'imgresize', 'webp2jpg', 'png2jpg']
};
function promoGroup(p) {
  const c = site.calculators.find(x => x.url === p.url); if (!c) return null;
  return Object.keys(PROMO_ON).find(g => PROMO_ON[g].includes(c.key)) || null;
}
/* Box Amazon (affiliazione): solo link di testo, nessun widget e nessun cookie su creditrix.it. Compare solo se site.json ha amazon.tag */
const AMZ = {
  tombola: { t: 'Giochi le feste dal vivo?', items: [
    ['Tombola con cartelle', 'Cartellone, numeri e cartelle per tutta la famiglia', 'tombola cartelle'],
    ['Tombola napoletana', 'La versione tradizionale con la smorfia', 'tombola napoletana'],
    ['Giochi da tavolo per le feste', 'Per quando la tombola è finita', 'giochi da tavolo famiglia natale'] ] },
  santa: { t: 'Ti serve un’idea per il regalo?', items: [
    ['Idee regalo sotto 10 €', 'Pensierini per colleghi e amici', 'idee regalo sotto 10 euro'],
    ['Idee regalo sotto 20 €', 'Per il budget classico del Secret Santa', 'idee regalo sotto 20 euro'],
    ['Regali divertenti', 'Per far ridere tutti all’apertura', 'regali divertenti'] ] },
  natale: { t: 'Ti manca ancora qualcosa per Natale?', items: [
    ['Idee regalo di Natale', 'Le più cercate di questi giorni', 'idee regalo natale'],
    ['Addobbi natalizi', 'Luci, palline e decorazioni', 'addobbi natalizi'],
    ['Calendario dell’Avvento', 'Anche per adulti', 'calendario avvento'] ] },
  capodanno: { t: 'Prepari la festa di Capodanno?', items: [
    ['Addobbi per Capodanno', 'Festoni, palloncini e numeri del nuovo anno', 'addobbi capodanno 2027'],
    ['Giochi di società', 'Per arrivare a mezzanotte', 'giochi di società adulti'],
    ['Biancheria rossa', 'Per chi segue la tradizione', 'intimo rosso capodanno'] ] },
  calendario: { t: 'Preferisci averlo su carta?', items: [
    ['Agenda 2027', 'Giornaliera o settimanale', 'agenda 2027'],
    ['Calendario da parete 2027', 'Per casa e ufficio', 'calendario parete 2027'],
    ['Planner da scrivania', 'Per organizzare la settimana', 'planner settimanale'] ] }
};
const AMZ_ON = { tombola: 'tombola', santa: 'santa', sorteggio: 'santa', natale: 'natale', capodanno: 'capodanno', calendario: 'calendario' };
function amazonBox(p) {
  const tag = site.amazon && site.amazon.tag; if (!tag) return '';
  const c = site.calculators.find(x => x.url === p.url); const g = c && AMZ[AMZ_ON[c.key]]; if (!g) return '';
  const u = q => `https://www.amazon.it/s?k=${encodeURIComponent(q).replace(/%20/g, '+')}&tag=${tag}`;
  return `<aside class="aff noprint" data-aff="amazon-${AMZ_ON[c.key]}" aria-label="Suggerimenti su Amazon"><p class="aff-t">${g.t}</p><div class="aff-l">${g.items.map(i => `<a class="aff-i" href="${u(i[2])}" rel="sponsored nofollow noopener" target="_blank"><b>${i[0]}</b><span>${i[1]}</span><i aria-hidden="true">Vedi su Amazon →</i></a>`).join('')}</div><p class="aff-d">Link affiliato. In qualità di Affiliato Amazon io ricevo un guadagno dagli acquisti idonei, senza costi in più per te.</p></aside>`;
}
function promo(key, p) {
  const vs = PROMO[key]; if (!vs) throw new Error('Promo sconosciuta ' + key);
  const page = encodeURIComponent(p.url.replace(/\//g, '') || 'home');
  const utm = (u, id, med) => `${u}?utm_source=creditrix&utm_medium=${med}&utm_campaign=${key}-${id}&utm_content=${page}`;
  const data = vs.map(x => ({ id: x.id, k: x.k, t: x.t, d: x.d, cta: x.cta, alt: x.alt, line: x.line, toast: x.toast,
    u: utm(x.u, x.id, 'box'), au: utm(x.au, x.id, 'box'), lu: utm(x.u, x.id, 'risultato'), tu: utm(x.u, x.id, 'copia') }));
  const x = data[0];
  p._promo = `<aside class="promo noprint" data-promo="${key}" data-variant="${x.id}" aria-label="Servizi di ${site.owner}"><div class="promo-m" aria-hidden="true">FF</div><div class="promo-b"><span class="promo-k">${x.k}</span><p class="promo-t">${x.t}</p><p class="promo-d">${x.d}</p><div class="promo-a"><a class="promo-cta" href="${x.u}" rel="noopener" target="_blank">${x.cta}<i aria-hidden="true">→</i></a><a class="promo-alt" href="${x.au}" rel="noopener" target="_blank">${x.alt}</a></div></div><script type="application/json" class="promo-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></aside>`;
  return '';
}
/* Widget incorporabili: /embed/<pagina>/ mostra solo il calcolatore, da mettere in un iframe su altri siti con link di credito */
const canEmbed = p => !isEn(p) && p.app && p.body.includes('{{trust}}') && !p.noembed && (p.index !== false || NOINDEX.has(p.url));
const slugOf = p => p.url.replace(/^\/|\/$/g, '');
function embedCode(p) {
  const s = slugOf(p), id = 'crx-' + s;
  return `<iframe id="${id}" src="${site.url}/embed/${s}/" title="${esc(p.app)}" loading="lazy" allow="clipboard-write" style="width:100%;max-width:760px;height:760px;border:0;border-radius:16px;display:block"></iframe>
<p style="font-size:13px;margin:6px 0 0">Calcolatore gratuito: <a href="${site.url}${p.url}">${esc(p.app)}</a> di creditrix.it</p>
<script>addEventListener('message',function(e){if(e.origin==='${site.url}'&&e.data&&e.data.crxH&&e.data.crx==='/embed/${s}/'){document.getElementById('${id}').style.height=e.data.crxH+'px'}})</script>`;
}
function embedBox(p) {
  return `<section class="embx noprint" id="incorpora"><h2>Metti questo calcolatore sul tuo sito</h2><p>Hai un blog, il sito di uno studio o una pagina per i tuoi clienti? Copia il codice e incolla il calcolatore dove vuoi, gratis. Lo aggiorno io quando cambiano aliquote e regole, e i dati inseriti restano nel browser di chi lo usa.</p><textarea id="embcode" readonly rows="5" aria-label="Codice da incorporare">${esc(embedCode(p))}</textarea><div class="embx-a"><button class="btn" type="button" id="embcp">Copia il codice</button><a href="/embed/${slugOf(p)}/" target="_blank" rel="noopener">Vedi l’anteprima</a></div><p class="embx-n">Funziona su WordPress (blocco HTML personalizzato), Wix, Squarespace e su ogni sito che accetta codice HTML. Ti chiedo solo di lasciare il link sotto il calcolatore. Altri calcolatori nella pagina <a href="/incorpora/">Calcolatori per il tuo sito</a>.</p></section>`;
}
function embedPage(p) {
  let pre = p.body.split('{{trust}}')[0].replace(/<div class="phead">[\s\S]*?<\/div>\s*/, '');
  pre = render(pre, p);
  const canon = site.url + p.url;
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.app)} | creditrix.it</title>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="${canon}">
<base target="_blank">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css?v=${site.version}">
<script defer src="https://stats.fabiofregoni.com/script.js" data-website-id="8c14bc8b-8ae9-496f-9edb-44dfe1a4a4ea" data-domains="creditrix.it" data-tag="embed"></script>
</head>
<body class="is-calc is-embed">
<main id="main">
${pre}
<p class="embf"><a href="${canon}" rel="noopener">${esc(p.app)}</a> · calcolatore gratuito di <a href="${site.url}/" rel="noopener">creditrix.it</a></p>
</main>
<script type="application/json" id="calcs">[]</script>
<script src="/assets/js/common.js?v=${site.version}" defer></script>
${(p.scripts || []).map(s => `<script src="${s}?v=${site.version}" defer></script>`).join('\n')}
</body>
</html>
`;
}
function embedList() {
  return `<div class="embl">${pages.filter(canEmbed).sort((a, b) => a.app.localeCompare(b.app, 'it')).map(p => `<details class="embi"><summary><b>${esc(p.app)}</b><span>${esc((site.calculators.find(c => c.url === p.url) || {}).desc || '')}</span></summary><textarea readonly rows="5" aria-label="Codice per ${esc(p.app)}" onfocus="this.select()">${esc(embedCode(p))}</textarea><p><a href="/embed/${slugOf(p)}/" target="_blank" rel="noopener">Anteprima</a> · <a href="${p.url}">Pagina completa</a></p></details>`).join('\n')}</div>`;
}
function render(body, p) {
  body = body
    .replace(/\{\{homecats\}\}/g, homecats).replace(/\{\{homesections\}\}/g, homesections).replace(/\{\{homehub\}\}/g, homehub)
    .replace(/\{\{partial:([\w-]+)((?:\|\w+=[^|}]*)*)\}\}/g, (_, n, a) => partial(n, a.split('|').filter(Boolean)))
    .replace(/\{\{updated\}\}/g, fmtDate(p.updated, isEn(p)))
    .replace(/\{\{grid:([\w,-]+)\}\}/g, (_, k) => toolGrid(k.split(',').map(x => site.calculators.find(c => c.key === x)), false))
    .replace(/\{\{feat:([\w,-]+)\}\}/g, (_, k) => { const a = k.split(','); return feat(a, a[0]); })
    .replace(/\{\{category:([\w-]+)\}\}/g, (_, k) => catList(k))
    .replace(/\{\{allcats\}\}/g, () => site.categories.map(c => { const g = catOf(c.key), n = catItems(c.key).length; return `<section class="allcat" id="${c.key}"><div class="band-h"><span class="band-ic">${g ? g.ic : ''}</span><div class="band-t"><h2><a href="${c.url}">${c.long}</a></h2><p>${n} strumenti gratuiti${g ? '. ' + g.d : ''}</p></div></div>\n${catList(c.key)}</section>`; }).join('\n'))
    .replace(/\{\{promo:([\w-]+)\}\}/g, (_, k) => promo(k, p))
    .replace(/\{\{trust\}\}/g, isEn(p) ? TRUST_EN : TRUST)
    .replace(/\{\{encards\}\}/g, () => enCards())
    .replace(/\{\{enbigfind\}\}/g, () => FIND('find bigfind', 'Search: percentage, VAT, interest…')).replace(/\{\{enhub\}\}/g, () => enhub()).replace(/\{\{enbands\}\}/g, () => enbands())
    .replace(/\{\{embedlist\}\}/g, () => embedList())
    .replace(/\{\{copy\}\}/g, isEn(p) ? COPY_EN : COPY)
    .replace(/\{\{bigfind\}\}/g, FIND('find bigfind', 'Cerca: IVA, TFR, interessi…'))
    .replace(/\{\{disclaimer\}\}/g, isEn(p) ? `<p class="disc">Results are estimates for information only and are not financial, tax or legal advice. For your own situation, check with an accountant or a qualified adviser.</p>` : `<p class="disc">I risultati sono indicativi e non costituiscono consulenza fiscale o legale. Per il tuo caso specifico rivolgiti a un commercialista o a un consulente del lavoro.</p>`)
    .replace(/\{\{owner\}\}/g, site.owner).replace(/\{\{vat\}\}/g, site.vat).replace(/\{\{email\}\}/g, site.email)
    .replace(/\{\{year\}\}/g, site.year).replace(/\{\{v\}\}/g, site.version);
  return body.replace(/\{\{side\}\}/g, () => side(p, body));
}

/* AdSense: client vuoto = niente; client pieno = meta di verifica + ads.txt; ads true + id slot = annunci (solo dopo approvazione e CMP attiva) */
const AD = site.adsense || {};
function adSlot(name) {
  const id = AD.ads && AD.client && AD.slots && AD.slots[name];
  if (!id) return '';
  return `<div class="adx noprint" data-ad="${name}"><span class="adx-l">Pubblicità</span><ins class="adsbygoogle" style="display:block" data-ad-client="${AD.client}" data-ad-slot="${id}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
}
function withAds(html, p) {
  if (!p.app) return html;
  const g = !p._promo && promoGroup(p); if (g) promo(g, p);
  if (p._promo && !html.includes('<div class="page">')) console.warn('Promo non inserita, manca .page: ' + p.url);
  if (canEmbed(p)) html = html.replace('</article>', () => embedBox(p) + '</article>');
  return html.replace('<div class="page">', () => amazonBox(p) + (p._promo || '') + adSlot('calc') + '<div class="page">').replace('<h2 id="faq">', () => adSlot('faq') + '<h2 id="faq">');
}
function page(p) {
  const canon = site.url + p.url;
  const robots = p.index === false ? '<meta name="robots" content="noindex,follow">' : '';
  const calcs = (isEn(p) ? EN.tools : site.calculators.filter(c => c.live)).map(c => ({ n: c.name, d: c.desc, u: c.url, k: c.kw || '' }));
  return `<!DOCTYPE html>
<html lang="${isEn(p) ? 'en' : 'it'}"${p.cur ? ` data-cur="${p.cur}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
${p.url === '/404.html' ? '' : `<link rel="canonical" href="${canon}">`}
${robots}
${hreflang(p)}
<meta name="theme-color" content="#ffffff">
${AD.client ? `<meta name="google-adsense-account" content="${AD.client}">` : ''}
${AD.ads && AD.client ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD.client}" crossorigin="anonymous"></script>` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="${isEn(p) ? 'en_US' : 'it_IT'}">
<meta property="og:site_name" content="creditrix.it">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${site.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css?v=${site.version}">
<script defer src="https://stats.fabiofregoni.com/script.js" data-website-id="8c14bc8b-8ae9-496f-9edb-44dfe1a4a4ea" data-domains="creditrix.it" data-performance="true" data-errors="true"></script>
${schema(p)}
</head>
<body${p.app ? ' class="is-calc"' : /\{\{category:/.test(p.body) ? ' class="is-hub"' : ''}>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><linearGradient id="icg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="48" y2="48"><stop offset="0" stop-color="#2438ff"/><stop offset="1" stop-color="#6b86ff"/></linearGradient></defs></svg>
${header(p)}
<main id="main"><div class="wrap">
${withAds(render(p.body, p).replace('{{crumbs}}', crumbs(p)), p)}
${p.app ? (isEn(p) ? `<p class="psign">Calculated on creditrix.it</p>` : `<p class="psign">Calcolo fatto su creditrix.it · Siti e landing page per professionisti: fabiofregoni.com</p>`) : ''}
</div></main>
${footer(p)}
<script type="application/json" id="calcs">${JSON.stringify(calcs)}</script>
<script src="/assets/js/common.js?v=${site.version}" defer></script>
${(p.scripts || []).map(s => `<script src="${s}?v=${site.version}" defer></script>`).join('\n')}
</body>
</html>
`;
}

// ---------- scrittura ----------
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(SRC, 'assets'), join(OUT, 'assets'), { recursive: true });
cpSync(join(SRC, 'static'), OUT, { recursive: true });

for (const p of pages) {
  const dest = join(OUT, p.out);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, page(p).replace(/\n{2,}/g, '\n'));
}

let nEmb = 0;
for (const p of pages.filter(canEmbed)) {
  const dest = join(OUT, 'embed', slugOf(p), 'index.html');
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, embedPage(p).replace(/\n{2,}/g, '\n')); nEmb++;
}
console.log(`Widget incorporabili: ${nEmb}`);

const urls = pages.filter(p => p.index !== false && p.url !== '/404.html').sort((a, b) => a.url.localeCompare(b.url));
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(p => `  <url><loc>${site.url}${p.url}</loc><lastmod>${p.updated}</lastmod></url>`).join('\n')}
</urlset>
`);
if (AD.client) writeFileSync(join(OUT, 'ads.txt'), `google.com, ${AD.client.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
console.log(`Creato dist/ con ${pages.length} pagine, ${urls.length} in sitemap.`);

/* llms.txt per assistenti AI (GEO): elenco dei calcolatori con la risposta in breve di ogni pagina */
{
  const strip = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const lines = site.calculators.filter(c => c.live && !c.noindex).map(c => {
    let tl = '';
    try { const h = readFileSync(join(OUT, c.url, 'index.html'), 'utf8'); const m = h.match(/<div class="tldr"[^>]*><b>In breve<\/b><p>([\s\S]*?)<\/p>/); if (m) tl = ' ' + strip(m[1]); } catch (e) {}
    return `- [${c.name}](${site.url}${c.url}): ${strip(c.desc)}.${tl}`;
  });
  writeFileSync(join(OUT, 'llms.txt'), `# creditrix.it

> Calcolatori fiscali e finanziari gratuiti per l'Italia, aggiornati al 2026: IVA, scorporo IVA, fattura di avvocati e professionisti, regime forfettario, stipendio netto, TFR, interessi legali e composti, percentuali e giorni tra date. Formule e aliquote controllate su fonti ufficiali (Agenzia delle Entrate, INPS, Normattiva, Banca d'Italia). I calcoli avvengono nel browser. A cura di ${site.owner}.

## Calcolatori

${lines.join('\n')}

## Informazioni

- [Metodologia e fonti](${site.url}/metodologia/): come verifico formule e aliquote
- [Tutti i calcolatori](${site.url}/calcolatori/)

## English

${EN.tools.map(c => `- [${c.name}](${site.url}${c.url}): ${c.desc}.`).join('\n')}
`);
}
