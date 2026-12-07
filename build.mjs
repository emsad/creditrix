// Build di creditrix.it: unisce layout comune e pagine, genera sitemap. Nessuna dipendenza.
// Uso: node build.mjs  →  crea la cartella dist/ pronta da caricare su Hostinger.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';

const ROOT = dirname(new URL(import.meta.url).pathname);
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'dist');
const site = JSON.parse(readFileSync(join(SRC, 'site.json'), 'utf8'));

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
  return { ...meta, url, out: rel, body: raw.slice(m[0].length) };
});

// ---------- parti comuni ----------
const LOGO = `<svg viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8" fill="#2438ff"/><rect x="7.5" y="10" width="13" height="2.8" rx="1.4" fill="#fff"/><rect x="7.5" y="15.2" width="13" height="2.8" rx="1.4" fill="#fff"/></svg>`;
const FIND = (cls, ph) => `<div class="${cls}" data-find><input type="search" placeholder="${ph}" aria-label="Cerca un calcolatore" autocomplete="off"><ul hidden></ul></div>`;
function header(p) {
  const nav = site.categories.map(c =>
    `<a href="${c.url}"${p.section === c.key ? ' aria-current="page"' : ''}>${c.name}</a>`).join('');
  return `<a class="skip" href="#main">Vai al contenuto</a>
<header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="creditrix.it, home">${LOGO}creditrix</a>
<nav class="nav" id="nav" aria-label="Principale">${nav}<a href="/calcolatori/">Tutti</a></nav>
${p.url === '/' ? '' : FIND('find', 'Cerca un calcolatore')}
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="Apri il menu"><span></span><span></span><span></span></button>
</div></header>
${mobileNav(p)}`;
}
/* Menu mobile: pannello a tutto schermo fuori dall'header (il backdrop-filter dell'header blocca i position:fixed interni) */
function mobileNav(p) {
  const hot = site.calculators.find(c => c.key === 'forfettario');
  const row = c => `<a class="mrow" href="${c.url}"${p.url === c.url ? ' aria-current="page"' : ''}><span class="mic">${IC[c.key] || ''}</span><span class="mtx"><b>${c.short}</b><small>${c.desc}</small></span><i aria-hidden="true">→</i></a>`;
  const groups = site.categories.map(cat => {
    const items = site.calculators.filter(c => c.live && c.cat === cat.key && c.key !== 'forfettario');
    if (!items.length) return '';
    return `<section class="mgrp"><a class="mcat" href="${cat.url}">${cat.name}<span>Vedi tutti</span></a>${items.map(row).join('')}</section>`;
  }).join('');
  return `<div class="mnav" id="mnav" hidden><div class="mnav-in">
${FIND('find mfind', 'Cosa vuoi calcolare?')}
<a class="mhot" href="${hot.url}"><span class="badge">Il più usato</span><b>${hot.name}</b><small>${hot.desc}</small><span class="go">${hot.cta}<i aria-hidden="true">→</i></span></a>
${groups}
<a class="mall" href="/calcolatori/">Tutti i calcolatori<i aria-hidden="true">→</i></a>
<p class="mfoot"><a href="/metodologia/">Metodologia e fonti</a><a href="/contatti/">Contatti</a></p>
</div></div>`;
}

function footer() {
  const cats = `<div><h2>Aree</h2><ul>${HOME.map(g => `<li><a href="${g.u}">${g.t}</a></li>`).join('')}</ul></div>`;
  return `<footer class="ftr"><div class="wrap">
<div class="top">
<div class="brand"><a class="logo" href="/">${LOGO}creditrix</a><p>Calcolatori gratuiti per fisco, lavoro e risparmio, con formule verificate su fonti ufficiali.</p></div>
${cats}
<div><h2>Il sito</h2><ul><li><a href="/calcolatori/">Tutti i calcolatori</a></li><li><a href="/metodologia/">Metodologia e fonti</a></li><li><a href="/contatti/">Contatti</a></li></ul></div>
<div><h2>Legale</h2><ul><li><a href="/note-legali/">Note legali</a></li><li><a href="/privacy/">Privacy</a></li><li><a href="/cookie/">Cookie</a></li></ul></div>
</div>
<div class="id"><p>© ${site.year} ${site.owner} · P.IVA ${site.vat} · <a href="mailto:${site.email}">${site.email}</a></p><p>Risultati indicativi, non costituiscono consulenza fiscale o legale.</p></div>
</div></footer>`;
}

// ---------- dati strutturati ----------
function schema(p) {
  const graph = [];
  const abs = u => site.url + u;
  if (p.crumbs) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [['Home', '/'], ...p.crumbs].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(u) }))
    });
  }
  if (p.app) {
    graph.push({
      '@type': 'WebApplication', name: p.app, url: abs(p.url), applicationCategory: p.appCat || 'FinanceApplication',
      operatingSystem: 'Any', inLanguage: 'it-IT', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      dateModified: p.updated, author: { '@type': 'Person', name: site.owner, url: site.url + '/metodologia/' }
    });
  }
  const faqs = [...p.body.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>\s*<div>([\s\S]*?)<\/div>\s*<\/details>/g)];
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({ '@type': 'Question', name: strip(f[1]), acceptedAnswer: { '@type': 'Answer', text: strip(f[2]) } }))
    });
  }
  if (p.url === '/') graph.push({ '@type': 'WebSite', name: 'creditrix.it', url: site.url + '/', inLanguage: 'it-IT' }, { '@type': 'Organization', name: 'creditrix.it', url: site.url + '/', logo: site.url + '/favicon.svg', email: 'info@creditrix.it', founder: { '@type': 'Person', name: site.owner } });
  return graph.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>` : '';
}

function crumbs(p) {
  if (!p.crumbs) return '';
  const items = [['Home', '/'], ...p.crumbs];
  return `<nav class="crumb" aria-label="Percorso"><ol>${items.map(([n, u], i) =>
    i === items.length - 1 ? `<li aria-current="page">${n}</li>` : `<li><a href="${u}">${n}</a></li>`).join('')}</ol></nav>`;
}

// ---------- sezioni riutilizzabili nel corpo ----------
const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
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
};
function feat(keys, hot) {
  return `<div class="feat">${keys.map(k => {
    const c = site.calculators.find(x => x.key === k);
    if (!c) throw new Error('Calcolatore sconosciuto ' + k);
    return `<a class="fcard${hot && c.key === hot ? ' hot' : ''}" href="${c.url}">${hot && c.key === hot ? '<span class="badge">Il più usato</span>' : ''}<span class="fic">${IC[k] || ''}</span><span class="cat">${catName(c.cat)}</span><b>${c.name}</b><span class="d">${c.desc}</span>${c.ex ? `<span class="ex">${c.ex}</span>` : ''}<span class="go">${c.cta || 'Calcola ora'}<i aria-hidden="true">→</i></span></a>`;
  }).join('')}</div>`;
}
function catList(key) { return feat(site.calculators.filter(c => c.cat === key).map(c => c.key)); }
function side(p, body) {
  const toc = [...body.matchAll(/<h2 id="([\w-]+)">(.*?)<\/h2>/g)].map(m => `<li><a href="#${m[1]}">${strip(m[2])}</a></li>`).join('');
  const rel = (p.related || []).map(k => site.calculators.find(x => x.key === k)).map(c =>
    c.live ? `<li><a href="${c.url}">${c.name}</a></li>` : `<li><span>${c.name} · in arrivo</span></li>`).join('');
  return `<aside class="side">${toc ? `<h2>In questa pagina</h2><ul class="toc">${toc}</ul>` : ''}${rel ? `<h2>Calcolatori correlati</h2><ul>${rel}</ul>` : ''}</aside>`;
}
const TRUST = `<ul class="trust"><li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>Calcolo nel tuo browser, nessun dato salvato</li><li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>Formule da fonti ufficiali</li><li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Aggiornato ogni anno a gennaio</li></ul>`;
const COPY = `<button class="btn" type="button" id="cp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>Copia risultato</button><button class="btn" type="button" id="sh"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>Copia link</button><button class="btn" type="button" id="pr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>Stampa o PDF</button>`;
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
    k: ['iva', 'scorporo', 'forfettario', 'piva', 'fattura', 'irpef', 'ravvedimento', 'imu', 'mora', 'pivacheck'] },
  { id: 'lavoro', t: 'Lavoro e pensione', d: 'Dalla busta paga al TFR, fino a NASpI e pensione. Per capire quanto entra davvero.', u: '/lavoro/',
    ic: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/><path d="M3 13h18"/>'),
    k: ['stipendio', 'tfr', 'tredicesima', 'pensione', 'naspi', 'ore'] },
  { id: 'soldi', t: 'Soldi, banca e valute', d: 'Interessi, rivalutazioni ISTAT, cambi aggiornati con i tassi BCE e controllo dell’IBAN.', u: '/risparmio/',
    ic: S('<circle cx="12" cy="12" r="9"/><path d="M15 9.5a3 3 0 0 0-5.5 1.5v2a3 3 0 0 0 5.5 1.5M8 11h5M8 13h5"/>'),
    k: ['interessi', 'legali', 'istat', 'valute', 'eurusd', 'lire', 'iban'] },
  { id: 'auto', t: 'Auto', d: 'Bollo, superbollo e passaggio di proprietà, con l’esenzione bollo 2027.', u: '/auto/',
    ic: S('<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13" r=".8"/><circle cx="16.5" cy="13" r=".8"/>'),
    k: ['bollo', 'superbollo', 'passaggio', 'cvkw'] },
  { id: 'date', t: 'Date e calendari', d: 'Giorni tra due date, giorni lavorativi, festività, ponti e conti alla rovescia.', u: '/date/',
    ic: S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    k: ['giorni', 'lavorativi', 'calendario', 'cal2026', 'festivi', 'eta', 'mancano', 'natale', 'capodanno'] },
  { id: 'calcoli', t: 'Percentuali e matematica', d: 'Percentuali, proporzioni, medie e unità di misura, senza formule da ricordare.', u: '/matematica/',
    ic: S('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
    k: ['percentuale', 'proporzioni', 'media', 'radice', 'romani', 'pollici'] },
  { id: 'pdf', t: 'PDF e immagini', d: 'Unisci, dividi e comprimi PDF, converti e riduci immagini. I file non lasciano il tuo computer.', u: '/pdf-immagini/',
    ic: S('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="m9 17 2.5-3 2 2 1.5-2 2 3"/>'),
    k: ['pdfmerge', 'pdfsplit', 'pdfcompress', 'jpgpdf', 'imgcompress', 'imgresize', 'webp2jpg', 'png2jpg'] },
  { id: 'testo', t: 'Testo e password', d: 'Conta caratteri e parole, copia simboli speciali, genera password sicure.', u: '/testo/',
    ic: S('<path d="M5 6h14M12 6v13M9 19h6"/>'),
    k: ['contatore', 'speciali', 'password', 'lorem', 'morse'] },
  { id: 'sorteggi', t: 'Sorteggi e giochi', d: 'Tombola, ruota della fortuna, dadi e Secret Santa. Estrazioni casuali vere, fatte nel browser.', u: '/sorteggi/',
    ic: S('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
    k: ['tombola', 'ruota', 'santa', 'sorteggio', 'moneta', 'dado', 'numero', 'sino'] }
];
function homejump() {
  return `<nav class="hjump" aria-label="Categorie">${HOME.map(g =>
    `<a href="#${g.id}"><span class="hj-ic">${g.ic}</span><b>${g.t}</b><small>${g.k.length} strumenti</small></a>`).join('')}</nav>`;
}
function homesections() {
  return HOME.map((g, i) => {
    const items = g.k.map(k => site.calculators.find(c => c.key === k && c.live)).filter(Boolean);
    return `<section class="band${i % 2 === 0 ? ' band-b' : ''}" id="${g.id}" aria-labelledby="h-${g.id}"><div class="wrap band-in">
<div class="band-h"><span class="band-n">${String(i + 1).padStart(2, '0')}</span><span class="band-ic">${g.ic}</span><h2 id="h-${g.id}">${g.t}</h2><p>${g.d}</p><a class="band-all" href="${g.u}">Vedi la sezione<i aria-hidden="true">→</i></a></div>
<ul class="band-g">${items.map(c => `<li><a href="${c.url}"><b>${c.short}</b><small>${c.desc}</small><i aria-hidden="true">→</i></a></li>`).join('')}</ul>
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
/* Box promozionale verso i miei servizi (nessun cookie: solo link con UTM, clic tracciato con Umami) */
const PROMO = {
  piva: {
    k: 'Da chi ha fatto questo sito',
    t: 'Hai una partita IVA? Il tuo sito dovrebbe portarti clienti.',
    d: 'Sono Fabio Fregoni, web designer da 18 anni. Creo siti e landing page per professionisti e piccole aziende che vogliono più richieste, non solo una vetrina. Il check-up della tua comunicazione è gratuito.',
    cta: 'Richiedi il check-up gratuito', u: 'https://fabiofregoni.com/analisi-gratuita/',
    alt: 'Scopri i servizi', au: 'https://fabiofregoni.com/servizi/'
  }
};
function promo(key, p) {
  const x = PROMO[key]; if (!x) throw new Error('Promo sconosciuta ' + key);
  const utm = u => `${u}?utm_source=creditrix&utm_medium=box&utm_campaign=${key}&utm_content=${encodeURIComponent(p.url.replace(/\//g, '') || 'home')}`;
  return `<aside class="promo noprint" data-promo="${key}" aria-label="Servizi di ${site.owner}"><div class="promo-m" aria-hidden="true">FF</div><div class="promo-b"><span class="promo-k">${x.k}</span><p class="promo-t">${x.t}</p><p class="promo-d">${x.d}</p><div class="promo-a"><a class="promo-cta" href="${utm(x.u)}" rel="noopener" target="_blank">${x.cta}<i aria-hidden="true">→</i></a><a class="promo-alt" href="${utm(x.au)}" rel="noopener" target="_blank">${x.alt}</a></div></div></aside>`;
}
function render(body, p) {
  body = body
    .replace(/\{\{homecats\}\}/g, homecats).replace(/\{\{homesections\}\}/g, homesections).replace(/\{\{homejump\}\}/g, homejump)
    .replace(/\{\{partial:([\w-]+)((?:\|\w+=[^|}]*)*)\}\}/g, (_, n, a) => partial(n, a.split('|').filter(Boolean)))
    .replace(/\{\{updated\}\}/g, fmtDate(p.updated))
    .replace(/\{\{grid:([\w,-]+)\}\}/g, (_, k) => feat(k.split(',')))
    .replace(/\{\{feat:([\w,-]+)\}\}/g, (_, k) => { const a = k.split(','); return feat(a, a[0]); })
    .replace(/\{\{category:([\w-]+)\}\}/g, (_, k) => catList(k))
    .replace(/\{\{promo:([\w-]+)\}\}/g, (_, k) => promo(k, p))
    .replace(/\{\{trust\}\}/g, TRUST)
    .replace(/\{\{copy\}\}/g, COPY)
    .replace(/\{\{bigfind\}\}/g, FIND('find bigfind', 'Cerca: IVA, TFR, interessi…'))
    .replace(/\{\{disclaimer\}\}/g, `<p class="disc">I risultati sono indicativi e non costituiscono consulenza fiscale o legale. Per il tuo caso specifico rivolgiti a un commercialista o a un consulente del lavoro.</p>`)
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
  return html.replace('<div class="page">', () => adSlot('calc') + '<div class="page">').replace('<h2 id="faq">', () => adSlot('faq') + '<h2 id="faq">');
}
function page(p) {
  const canon = site.url + p.url;
  const robots = p.index === false ? '<meta name="robots" content="noindex,follow">' : '';
  const calcs = site.calculators.filter(c => c.live).map(c => ({ n: c.name, d: c.desc, u: c.url, k: c.kw || '' }));
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
${p.url === '/404.html' ? '' : `<link rel="canonical" href="${canon}">`}
${robots}
<meta name="theme-color" content="#ffffff">
${AD.client ? `<meta name="google-adsense-account" content="${AD.client}">` : ''}
${AD.ads && AD.client ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD.client}" crossorigin="anonymous"></script>` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="it_IT">
<meta property="og:site_name" content="creditrix.it">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${site.url}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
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
</div></main>
${footer()}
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
  const lines = site.calculators.filter(c => c.live).map(c => {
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
`);
}
