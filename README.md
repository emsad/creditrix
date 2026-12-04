# creditrix.it

Sito statico di calcolatori. HTML, CSS e JavaScript, nessun CMS e nessuna dipendenza.

## Struttura
- `src/site.json` dati del sito: titolare, P.IVA, email, categorie, elenco calcolatori (`live: true` quando una pagina è online)
- `src/pages/` una cartella per pagina, ogni file inizia con un blocco `<!--meta {...} -->` (title, description, breadcrumb, data di aggiornamento, script)
- `src/partials/` pezzi riutilizzati (il calcolatore IVA usato da calcolo e scorporo)
- `src/assets/` CSS, JS dei calcolatori, font Figtree ospitato in locale (licenza OFL)
- `src/static/` file copiati così come sono (.htaccess, favicon)
- `build.mjs` genera `dist/` con header e footer comuni, dati strutturati Schema.org (FAQ estratte da `<details class="faq">`), sitemap.xml e robots.txt

## Comandi
```
node build.mjs                 # crea dist/
cd dist && python3 -m http.server 8000   # anteprima su http://localhost:8000
```
Per pubblicare si carica il contenuto di `dist/` nella cartella public_html del dominio.

## Segnaposti nelle pagine
`{{updated}}` `{{disclaimer}}` `{{related:iva,tfr}}` `{{category:fisco}}` `{{homecats}}` `{{partial:nome|chiave=valore}}` `{{owner}}` `{{vat}}` `{{email}}`

## Aggiornamenti periodici
- Ogni mese: coefficiente TFR del mese in `src/assets/js/tfr.js` (array CUR)
- Ogni gennaio: coefficiente TFR di dicembre (DEC), scaglioni IRPEF, tasso legale, aliquote IVA, date `updated` delle pagine. Dal 2027 citare il Testo unico IVA (D.Lgs. 10/2026)
- Dopo ogni modifica a CSS o JS aumentare `version` in `site.json` per svuotare la cache
