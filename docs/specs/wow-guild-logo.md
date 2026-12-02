# Tool: Crea emblema gilda (Azeroth Accord)

Specifica del tool `wow-guild-logo` del sito. Stato: **implementato** (2026-12-02).

## 1. Scopo

[Azeroth Accord](https://github.com/Finland6738/azeroth-accord) (addon per WoW Forever) permette al Guild Master e agli
ufficiali di mettere **una loro immagine** nello scudo dello stemma della gilda (issue #401 di Accord). Un addon non può
aprire un file né decodificare un'immagine: l'immagine diventa un **codice di testo** fuori dal gioco e il GM lo incolla
in Accord (*Officers → Public profile → Identity → Custom logo*).

Questo tool è il convertitore: trasforma un'immagine in quel codice, nel browser.

- Indirizzo: `https://finland6738.github.io/<lingua>/tools/wow-guild-logo/` (per esempio `/en/tools/wow-guild-logo/`).
  Lo linka la wiki inglese di Accord (*Guild discovery → A custom logo*); **l'addon non ha link** (dice "see the wiki").
- Sostituisce la pagina `site/emblem/` che era nel repository di Accord (pubblicata il 2026-12-02 come
  `finland6738.github.io/azeroth-accord/emblem/`): da qui in avanti il convertitore vive solo su questo sito.

## 2. Regole

1. **L'immagine resta nel browser.** Nessun upload, nessuna richiesta di rete fatta dal tool, nessun cookie, nessun dato
   salvato (neanche in `localStorage`). Il chip "Runs locally in your browser" della pagina dei tool vale alla lettera.
2. **Nessuna libreria esterna**: solo API del browser (`canvas`, `CompressionStream`, `btoa`, `navigator.clipboard`).
3. **Il formato del codice è quello di Accord**, numero per numero. Il riferimento è `tools/logo_code.py` nel repository
   di Accord (e la sua specifica, SPEC-25 §3.8); il decodificatore è `AzerothAccord/Data/GuildLogo.lua`. Il tool non
   cambia mai il formato da solo: un cambiamento passa prima da Accord (nuova versione del codice, nuovo prefisso).
4. **Interfaccia nelle nove lingue del sito** (`tools.wow-guild-logo.*` in `src/i18n/locales/*.json`; `npm run
   i18n:check` deve restare pulito). I nomi dei comandi di Accord (*Officers*, *Public profile*, *Identity*, *Custom
   logo*, *Save logo*, *Remove logo*, *Settings*, *Appearance*, *Show custom guild logos*) restano **in inglese**, tra
   corsivi, perché in Accord il giocatore li vede nella lingua scelta e l'inglese è quella di base: chi gioca in un'altra
   lingua li riconosce dal posto, e la pagina dice dove si trovano.
5. Il tool rispetta il design del sito (token di `global.css`, classi di `tools.css`, icone Material Symbols già nel
   sottoinsieme), il tema chiaro e scuro, la tastiera e i lettori di schermo, e la larghezza di un telefono.

## 3. Il codice (riassunto del formato di Accord)

| Cosa | Valore |
| --- | --- |
| Griglia | 48 × 56 celle sopra il riquadro dello scudo di `emblem_field.tga` (x 21–107, y 8–124 su 128) |
| Forma | tabella `INSET` (celle vuote a sinistra e a destra di ogni riga); le celle fuori dallo scudo valgono 0 |
| Campionamento | 6 × 6 punti per cella; *Whole image* = contenuta, *Fill the shield* = coperta e centrata; la trasparenza si mescola con nero o bianco |
| Colori | median cut a ≤ 32 colori (2–32 scelti dall'utente); la tavolozza nell'ordine del primo uso |
| Semplificazione | al più 640 rettangoli di un colore (corse di una riga unite con la stessa corsa sotto); oltre: despeckle, poi un colore in meno, finché basta |
| Byte | `1, 48, 56, n`, la tavolozza (`r, g, b` × n), le corse `(indice, lunghezza ≤ 255)`, l'Adler-32 dei byte precedenti (4 byte, big-endian) |
| Testo | zlib (RFC 1950, `CompressionStream("deflate")`), Base64, prefisso `ACL1:`, al più 4000 caratteri |
| Liste | sotto i 64 px Accord disegna una griglia 24 × 28 (ogni blocco 2 × 2 prende l'indice più frequente, il più basso a pari merito; vuoto se meno di due celle sono nello scudo) |
| Bordo | il campo dello scudo prende il colore più usato dalla prima e dall'ultima cella di ogni riga (il più basso a pari merito) |

Il codice contiene solo colori di pixel: niente che possa essere eseguito.

## 4. Pagina

Il tool si chiama **Crea emblema gilda** (*Create guild emblem*), sta nella categoria **Gaming**, icona `shield`, slug `wow-guild-logo` (l'indirizzo non cambia con il nome).

1. **Immagine**: zona in cui trascinare un file, clic o tastiera (Invio, Spazio) per sceglierlo, oppure incolla
   (Ctrl+V). PNG, JPG o WebP, al più 4096 px per lato. Messaggi chiari per un formato sbagliato, un'immagine illeggibile
   o troppo grande.
2. **Adattamento**: *Whole image* (predefinito), *Fill the shield* o *Centered* (l'immagine intera in un riquadro al 72% dello scudo, alzato del 5% della sua altezza perché lo scudo si stringe in basso; è solo un modo di campionare, il formato del codice non cambia); zone trasparenti **nere** (predefinito) o
   **bianche**; cursore dei colori 2–32 (predefinito 32), con il numero accanto.
3. **Anteprima**: lo scudo come lo disegna Accord, sulla pagina della gilda (300 px, con lucentezza e cornice metallica)
   e nelle liste (48 px, senza cornice), disegnato con gli stessi rettangoli (`placed`) che usa l'addon. Le immagini
   dello scudo sono in `public/tools/wow-guild-logo/` (`emblem_field.png`, `emblem_gloss.png`, `emblem_frame.png`, dalle
   texture di Accord, GPL-3.0). Sotto: colori, texture, caratteri, e un avviso se l'immagine è stata semplificata.
4. **Codice**: area di testo in sola lettura e pulsante *Copia* (con il toast del sito); se la clipboard è bloccata,
   il testo viene selezionato per Ctrl+C.
5. **Come usarlo in Accord**: tre passi (dove incollare, *Save logo*, chi lo vede e *Remove logo*), la nota
   sull'impostazione *Show custom guild logos* e "usa solo immagini che hai il diritto di usare".

Errori: immagine troppo dettagliata anche con 2 colori ("prova un'immagine più semplice"); codice oltre 4000 caratteri
("prova meno colori").

## 5. File

| File | Cosa |
| --- | --- |
| `src/scripts/guild-logo.ts` | l'algoritmo (campionamento, median cut, semplificazione, rettangoli, codice); nessun accesso al DOM, gira anche in Node |
| `src/tools/WowGuildLogo.astro` | markup, stile e script della pagina |
| `src/tools/registry.ts`, `src/tools/components.ts` | la registrazione |
| `src/i18n/locales/*.json` | i testi `tools.wow-guild-logo.*` in nove lingue |
| `public/tools/wow-guild-logo/*.png` | le immagini dello scudo |
| `scripts/check-guild-logo.mjs`, `scripts/fixtures/guild-logo.json` | il controllo incrociato (`npm run logo:check`) |

## 6. Verifica

- `npm run logo:check`: rifà con `guild-logo.ts` le quattro immagini di prova di Accord (`star_black`, `star_white`,
  `photo`, `photo_few`, generate dal codice come in `tools/logo_code.py fixtures`) e confronta le celle e la tavolozza
  con quelle scritte dal riferimento Python (`scripts/fixtures/guild-logo.json`, copiate da
  `Tests/fixtures/logo_codes.lua` di Accord). Poi decodifica il proprio codice (zlib, Adler-32, corse) e controlla che
  ridia le stesse celle. Quando Accord cambia le fixture, si ricopiano qui.
- `npm run check`, `npm run i18n:check`, `npm run build`.
- A mano nel browser: un'immagine con trasparenza, una foto, il cursore dei colori, copia, tema chiaro, telefono.
- Il codice copiato dal sito deve passare il decodificatore di Accord (`python -X utf8 tools/logo_code.py decode`
  nel repository di Accord).
