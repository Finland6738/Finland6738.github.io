# Finland6738.github.io

Sito personale di Finland: portfolio, community, giochi e una raccolta di tool gratuiti.
Costruito con [Astro](https://astro.build), statico, pubblicato su GitHub Pages da GitHub Actions.

## Sviluppo

```powershell
npm install
npm run dev        # http://localhost:4321
npm run build      # genera dist/
npm run check      # controllo dei tipi
npm run i18n:check # chiavi mancanti nelle traduzioni
npm run logo:check # il logo della gilda di WoW uguale al riferimento di Azeroth Accord
```

## Dove si modifica cosa

| Cosa | File |
| --- | --- |
| Link, username, Twitch, X, GoatCounter | `src/data/site.ts` |
| Server Discord e ruoli | `communities` in `src/data/site.ts` |
| Giochi | `games` in `src/data/site.ts` (testi in `gaming.*` nelle lingue) |
| Progetti in vetrina | `src/data/projects.ts` (descrizioni in `projects.items.*`) |
| Testi in tutte le lingue | `src/i18n/locales/<lingua>.json` (l'inglese è il riferimento) |
| Colori, font, spaziature | `src/styles/global.css` (token in `:root`) |

Stelle e date dei repository e numero di membri Discord vengono letti a ogni build;
il workflow ricostruisce il sito ogni giorno, quindi i numeri si aggiornano da soli.

## Aggiungere un tool

1. Crea `src/tools/NomeTool.astro` (markup + `<script>`), prendendo spunto da uno esistente.
2. Registralo in `src/tools/registry.ts` e in `src/tools/components.ts`.
3. Aggiungi i testi sotto `tools.<slug>` in `src/i18n/locales/en.json`
   (le altre lingue usano l'inglese finché non le traduci; `npm run i18n:check` ti dice cosa manca).

Le specifiche dei tool più grandi sono in `docs/specs/` (per esempio
[il logo della gilda di WoW](docs/specs/wow-guild-logo.md), il convertitore di immagini per Azeroth Accord).

## Icone

Le icone sono Material Symbols Rounded, ridotte alle sole usate (circa 28 KB).
Per aggiungerne una: inserisci il nome in `src/data/icons.json` e rigenera il font
(serve Python con `fonttools` e `brotli`):

```powershell
python scripts/build-icons.py "C:\percorso\Material_Symbols_Outlined,Material_Symbols_Rounded,Material_Symbols_Sharp.zip"
```

## Asset del brand

Gli originali sono in `_design/brand-raw/`. `python scripts/build-brand.py` rigenera
orso trasparente, firma "Finland" (maschera alfa), favicon e immagine social.

## Easter egg

Konami code, cinque clic sull'orso, e il terminale con <kbd>~</kbd> o <kbd>\</kbd>.
