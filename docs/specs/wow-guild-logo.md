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

## 3. Il codice (riassunto del formato 2 di Accord)

Il proprietario il 2026-12-02 ha chiesto un logo **scalabile, con il massimo possibile**, il cui codice viaggia in
Accord come **messaggio a sé** (al più 15000 caratteri), separato dal resto della sincronizzazione. Il primo formato
(`ACL1:`, 48 × 56, 32 colori) non è mai uscito in una versione di Accord e non si legge più.

| Cosa | Valore |
| --- | --- |
| Griglia | **scalabile**: W × altezza(W) **celle quadrate** sopra il riquadro dello scudo di `emblem_field.tga` (x 21–107, y 8–124 su 128); W da 16 a 192, altezza(W) = ⌊W · 116 / 86 + 0,5⌋ (al più **192 × 259**) |
| Forma | tabella `ROWS`: per ognuna delle 116 righe di pixel del riquadro, i pixel tagliati per lato; la cella è dentro se il centro della sua colonna sta nella riga del suo centro; fuori vale 0 |
| Campionamento | 4 × 4 punti per cella; *Whole image* = contenuta, *Fill the shield* = coperta, *Centered* = contenuta in un riquadro al 72 % dello scudo alzato del 5 % della sua altezza; la trasparenza si mescola con nero o bianco |
| Colori | median cut fino a **255** colori (2–255 scelti dall'utente); la tavolozza nell'ordine del primo uso |
| Byte | `2, W, n`, la tavolozza (`r, g, b` × n), le corse `(indice, lunghezza ≤ 255)`, l'Adler-32 dei byte precedenti (4 byte, big-endian) |
| Testo | zlib (RFC 1950, `CompressionStream("deflate")`), Base64, prefisso `ACL2:`, al più **15000 caratteri** |
| Semplificazione | solo per la lunghezza: un codice oltre 15000 caratteri si rifà con meno colori (× 3/4, fino a 16), poi con W − 16 e i colori chiesti, finché ci sta |
| Disegno | Accord disegna al più **una cella per pixel fisico** dello scudo (la griglia si ricampiona: ogni cella prende quella sotto il suo centro) e al più **3000 texture** (oltre, la griglia si stringe del 15 % alla volta), agganciato ai pixel; l'anteprima del tool fa lo stesso (`level`, `placed`) |
| Bordo | il campo dello scudo prende il colore più usato dalla prima e dall'ultima cella dentro lo scudo di ogni riga (il più basso a pari merito) |

Il codice contiene solo colori di pixel: niente che possa essere eseguito.

## 4. Pagina

Il tool si chiama **Crea emblema gilda** (*Create guild emblem*), sta nella categoria **Gaming**, icona `shield`, slug `wow-guild-logo` (l'indirizzo non cambia con il nome).

1. **Immagine**: zona in cui trascinare un file, clic o tastiera (Invio, Spazio) per sceglierlo, oppure incolla
   (Ctrl+V). PNG, JPG o WebP, al più 4096 px per lato. Messaggi chiari per un formato sbagliato, un'immagine illeggibile
   o troppo grande.
2. **Adattamento**: *Whole image* (predefinito), *Fill the shield* o *Centered*; zone trasparenti **nere**
   (predefinito) o **bianche**; cursore del **dettaglio** 16–192 a passi di 8 (predefinito 192, mostra W × altezza) e
   dei **colori** 2–255 (predefinito 255). I cursori convertono di nuovo quando si fermano (250 ms); una conversione
   vecchia si ferma quando ne parte una nuova.
3. **Anteprima**: lo scudo come lo disegna Accord, con gli stessi rettangoli (`placed`) e la stessa griglia per pixel
   (`level`): la pagina della gilda **ingrandita** (150 unità a 2 pixel per unità, come uno schermo grande), la pagina
   della gilda **alla misura vera** (150 px) e una riga delle **liste** (28 px, senza cornice), tutte alla densità di
   pixel dello schermo. Le immagini dello scudo sono in `public/tools/wow-guild-logo/` (`emblem_field.png`,
   `emblem_gloss.png`, `emblem_frame.png`, dalle texture di Accord, GPL-3.0). Sotto: pixel, colori, caratteri, e un
   avviso se l'immagine è stata semplificata per stare nei 15000 caratteri.
4. **Codice**: area di testo in sola lettura e pulsante *Copia* (con il toast del sito); se la clipboard è bloccata,
   il testo viene selezionato per Ctrl+C.
5. **Come usarlo in Accord**: tre passi (dove incollare, *Save logo*, chi lo vede e *Remove logo*), la nota
   sull'impostazione *Show custom guild logos* e "usa solo immagini che hai il diritto di usare".

Errore: un'immagine che non sta nei 15000 caratteri nemmeno a 16 celle e 16 colori ("prova un'immagine più semplice").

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

- `npm run logo:check`: rifà con `guild-logo.ts` le sei immagini di prova di Accord (`star_black`, `star_white`,
  `photo`, `photo_few`, `star_center`, `photo_max` fino a 192 × 259 e 255 colori, generate dal codice come in
  `tools/logo_code.py fixtures`) e confronta larghezza, ogni cella, tavolozza, rettangoli e bordo con quelli scritti dal
  riferimento Python (`scripts/fixtures/guild-logo.json`, copiate da
  `Tests/fixtures/logo_codes.lua` di Accord). Poi decodifica il proprio codice (zlib, Adler-32, corse) e controlla che
  ridia le stesse celle. Quando Accord cambia le fixture, si ricopiano qui.
- `npm run check`, `npm run i18n:check`, `npm run build`.
- A mano nel browser: un'immagine con trasparenza, una foto, i cursori del dettaglio e dei colori, copia, tema chiaro, telefono.
- Il codice copiato dal sito deve passare il decodificatore di Accord (`python -X utf8 tools/logo_code.py decode`
  nel repository di Accord).
