# ACN Skatt

ACN Skatt hjelper deg med å beregne formue, skattepliktig utbytte, gevinst og tap på Accenture-aksjer til den norske skattemeldingen. Appen passer særlig for deg som kjøper aksjer gjennom ESPP. Du kan også registrere ordinære kjøp, reinvestert utbytte, VEIP-kjøp og mottatte RSU-aksjer.

Skjermingsfradraget beregnes for hver aksje. Appen holder oversikt over hvor mye skjerming som går med til utbytte og gevinst, og hvor mye som følger aksjen videre. Ta derfor med hele kjøps- og salgshistorikken, ikke bare handlene fra det siste året.

Åpne [acnskatt.app](https://acnskatt.app) eller bruk den frakoblede filen `ACN-Skatt.html`. Beregningene skjer i nettleseren din. Ingen porteføljedata sendes til en server. Nettversjonen har planlagte oppdateringer av kurser og satser tirsdag til lørdag. Den frakoblede filen må du selv bytte ut for å få nye data.

## Hvordan fungerer det?

For vanlige ESPP-kjøp i UBS trenger du normalt bare kjøpsdato og antall hele aksjer. Appen bruker innebygde aksjekurser, valutakurser, utbyttedatoer, utbyttesatser og skjermingsrenter. For andre handler oppgir du blant annet faktisk pris, kostnader eller dokumentert inngangsverdi.

Lagre porteføljen som en privat JSON-fil. Neste gang åpner du filen, legger til nye handler og kontrollerer tallene mot årsoppgavene fra bankene dine. Husk å lagre den oppdaterte filen.

På **Oversikt** kan du følge beholdningen over tid og se anslått avkastning før og etter skatt. Under **Kildeskatt** ser du blant annet hva du har spart med V2A. **Simuler salg** lar deg prøve ulike salg uten å endre porteføljen.

## Første gang

**Utforsk demo** åpner et vindu med to valg. **Enkel portefølje** viser alle ti ESPP-rundene i 2022–2026, ett salg og V2A fra 2024. Skjermingen dekker hele utbyttet i 2025. **Sammensatt portefølje** viser ESPP fra 2012, VEIP-kjøp og mottatte RSU-aksjer fra 2020, to banker og flere delsalg i 2025. Bonusaksjer fra VEIP er ført som egne RSU-transaksjoner med notatet «VEIP-bonus». Demo, omvisning og import starter med forrige inntektsår, eller første kjøpsår hvis porteføljen er nyere. De bruker samme skjermingsrenter; demoen fyller ikke inn ukjente satser.

En kort omvisning starter første gang du velger tom portefølje, utforsker demoen eller fullfører en import fra startsiden. Velg **Avslutt omvisning** eller trykk Escape for å hoppe over. Nettleseren husker valget. Du kan alltid starte på nytt fra **Brukerveiledning → Start omvisning**. Åpner du en JSON-fil eller gjenoppretter et utkast, starter ingen omvisning automatisk.

Omvisningen viser alltid eksempeltall, også når du har åpnet din egen portefølje. «Lagre fil» vises for å forklare hvordan du tar vare på porteføljen, men kan ikke brukes under omvisningen. Etterpå er du tilbake i din egen portefølje. Er den tom, vises «Slik kommer du i gang» frem til første kjøp.

De fem første stegene viser veien fra porteføljefil til skattemelding. De åtte siste viser blant annet avkastning, utbytte, skjerming, kildeskatt og simulering av salg. Du trenger ikke gå inn på sidene under **Innsikt** for å fylle ut skattemeldingen.

Under **Utbytte → Ditt utbytte per år** viser søylene skattepliktig og skjermet utbytte etter inntektsår. Hold pekeren over en søyle eller bruk piltastene i diagrammet for å se brutto utbytte og fordelingen. Hvis skjerming ikke kan beregnes, vises kjent brutto utbytte som en grå søyle uten skattefordeling. Inntektsåret kan avvike fra utbetalingsåret ved utbetaling etter nyttår. Under **Skjerming** viser diagrammet både skjerming brukt på utbytte og gevinst og det som føres videre til neste år.

Under **Hjelp og veiledning → Brukerveiledning** finner du [Den komplette guiden til aksjer, skatt, skattemelding og Accenture-aksjer](https://guide.acnskatt.app). Presentasjonen åpnes i en ny fane og krever nettforbindelse. Bruk e-postknappen på kortet for å be om en kalenderinvitasjon til neste gjennomgang i Accenture.

1. Velg **Start tom portefølje** for å registrere handler selv, eller **Fortsett der du slapp** for å åpne en lagret JSON-fil. Har du brukt skjermingskalkulatoren i Excel, kan du hente kjøpene med **Tidligere kalkulator**.
2. Under **Transaksjoner → Flere ESPP-kjøp samtidig** kan du angi antall per runde i UBS. Har du allerede en kjøpsliste, kan du velge en av de to importene på startsiden eller under **Transaksjoner**.
3. Legg inn alle andre kjøp og salg i samme aksjeklasse, også i andre direkte eide depoter. Registrer faktiske salg med pris og gebyr i USD. Legg inn interne flyttinger som «Flytting».
4. Velg **Lagre fil** og ta vare på den nyeste `.json`-filen i en privat mappe utenfor Git-prosjektet, for eksempel i iCloud Drive eller OneDrive. Når bare du har tilgang til mappen, er lagring uten passord enklest. Åpne siste versjon neste gang.
5. Velg **Skattemelding** og riktig år. Følg veiledningen for «Utenlandske aksjer» og kontroller det som allerede er ført for hver bank. Tallene gjelder alle banker samlet. Velg NOK eller USD for formue og skattepliktig utbytte. Ved delvis skjerming viser ≈ et anslag i USD basert på den skattepliktige andelen av årets brutto utbytte. Bruk «Skriv ut / PDF» for å ta vare på beregningene.

### Import av kjøp

- **Tidligere kalkulator** henter kjøpsdato, antall, ticker og eventuelt notat fra arket «Transjer» i den tidligere skjermingskalkulatoren (Excel-fil).
- **Excel eller CSV** leser kolonne A (dato) og B (antall hele aksjer) i første ark av en `.xlsx` eller to kolonner i en `.csv`. Det er valgfritt med overskrifter. Før eksempelvis `01.05.2024;12` eller `2024-05-01,12`. Du kan også bruke tabulator. Skriv antall uten punktum eller komma, for eksempel `1000`. Hvis kalkulatoren ikke kan leses, kan du kopiere bare dato og antall til en slik fil.
- Kontroller radene før du bekrefter. Vanlige kjøpsrunder forhåndsvelges som ESPP i UBS. Datoer utenom rundene og mulige duplikater må velges manuelt. Bruk **Rediger type og bank** ved avvik. Oppgi pris eller dokumentert inngangsverdi når kjøpstypen krever det.

Importen foregår lokalt og leser også skjulte rader. Lagrede celleverdier brukes uten å kjøre formler. Salg, utbytter, kurser og gamle skjermingssaldoer importeres ikke.

**Kan ikke åpne JSON-filen?** Ved feil vises et eksempel ved siden av filen. Velg **Enkel** eller **Sammensatt** for å se og laste ned den aktuelle demoporteføljen. Den sammensatte viser blant annet fordeling av et delsalg mellom kjøp fra samme dag, flytting, en utelatt kjøpsrunde og manuell bankfordeling av en utbetaling. Bruk snarveiene under eksemplet for å se de aktuelle linjene. Store filer vises som utdrag. Rett en kopi av originalen. Ved feil passord vises ikke porteføljeinnholdet. Du kan også slå opp alle feltene under **Brukerveiledning → Hva betyr feltene i JSON-filen?**

### Prøv alternative beregningsmetoder

Under **Kurser og satser** kan du prøve to metoder hver for seg eller samtidig. Kortet viser hvilke valg som har betydning for porteføljen. Begge bryterne er av som standard.

- **Bruk sluttkurs ved ESPP-kjøp** sammenligner med den tidligere Excel-kalkulatoren. ESPP-programmet bruker normalt gjennomsnittet av høyeste og laveste kurs på handelsdagen. Egne kurser og dokumenterte inngangsverdier beholdes. Under **Skjerming → Historikk i kroner** kan du finne det første året med avvik.
- **Bruk utbetalingsdato for skatt på utbytte** bytter fra ex-dato til utbetalingsdato for inntektsår og norsk skattesats. Det kan gjøre en forskjell ved årsskiftet eller en satsendring, som 6. oktober 2022.

Valgene vises i appen og på utskriften, men lagres ikke i porteføljefilen. **Tilbakestill til standard** slår av begge bryterne uten å fjerne midlertidige verdier eller V2A-valg. Ny innlasting eller bytte av portefølje avslutter økten.

Skatteetaten publiserer normalt fjorårets skjermingsrente i løpet av januar. Når renten er det eneste som mangler, kan du velge **Legg inn midlertidig rente** ved beregningen. Inntektsåret er forhåndsvalgt. Et anslag gjelder bare i denne økten. Kontroller resultatet med fastsatt rente før du bruker det i skattemeldingen.

**Kurser og satser** viser en melding øverst på siden hvis fjorårets rente mangler, også når den ikke trengs i dine beregninger. Mangler renten fortsatt fra 1. februar, kan du følge lenken i meldingen for å sjekke om Skatteetaten har publisert den. Send gjerne en e-post til utvikleren hvis renten er publisert, men mangler i den nyeste versjonen av ACN Skatt.

## Funksjoner

- Klikk på versjonen på startsiden eller nederst på hver side for å lese endringsloggen. Bytt språk med **EN** eller **NO**. Nettleseren husker språk, tema og graftype hvis lokal lagring er tilgjengelig. Filen har samme format på begge språk.
- Slipp en JSON-fil på **Fortsett der du slapp** for å åpne en kopi. Nye nedlastinger får norsk dato og klokkeslett i filnavnet. Ved direkte oppdatering beholder filen navnet. Du kan angre og gjøre om opptil 30 endringer i den åpne porteføljen. En hel import teller som én endring. Angring oppdaterer også filen ved autolagring. Historikken slettes ved filbytte.
- **Transaksjoner → Lim inn kjøp** leser dato og antall per linje. Bruk for eksempel `01.05.2024 10`. Se etter mistenkelige verdier og mulige duplikater før du bekrefter. Manglende ESPP-runder mellom første og siste kjøp vises sammen med et eget forslag om siste runde. Trykk på **Deltok ikke** ved en kjent pause.
- Et bankvarsel gjelder første negative beholdning på en handelsdato. Det kan skyldes en glemt flytting. Bare banker med positiv saldo telles som aktive. Klikk på kjøpsdatoen under **Transaksjoner** eller **Skjerming** for å følge ett kjøp år for år. Du kan veksle mellom beløp per aksje og totalt per rad.
- **Vis beregning** åpner grunnlaget for utvalgte kort. På oversikten finner du knappen ved **Anslått ESPP-rabatt**. Velg **Flere detaljer** på skjermingskortet for å gå til **Skjerming**. Velg et beløp og åpne et kjøp eller en utbetaling for å se satsene, kildene og hva som er beregnet.
- **Skattemelding** tilbyr én side med nøkkeltall eller detaljert utskrift. Begge viser versjon, dato for fellesdata og eventuelle midlertidige valg. Bruk A4 med normal skalering.
- **Utbytte** viser kommende kunngjort betaling separat fra mottatte beløp. **Kildeskatt → Legg til V2A** lar deg velge bank, startdato og en eventuell annen sluttdato. Velg **Annen bank …** for å skrive inn et eget navn. Banken kan også velges når du registrerer kjøp. Velg 7, 14, 30, 60, 90 eller 180 dager og trykk **Påminnelse om fornyelse** ved perioden. Åpne `.ics`-filen i kalenderen din for å legge til påminnelsen. Har valgt påminnelsesdato passert, brukes dagens dato. En påminnelse vises i appen det siste året før utløp.
- **Hurtigtaster:** `⌘S` lagrer, `⌘Z` angrer og `⇧⌘Z` gjør om på Mac. På andre maskiner bruker du `Ctrl+S`, `Ctrl+Z` og `Ctrl+Y`. Hold pekeren over knappene for å se dem. Har du allerede valgt en fil appen kan skrive til, lagres den direkte. Ellers åpnes lagringsdialogen. I tekstfelt gjelder nettleserens vanlige angring.
- **Oversikt → Beholdning over tid** åpnes med en detaljert graf. Den viser markedsverdien sammen med det du betalte for aksjene du eide på hvert tidspunkt. Velg 1 år, 5 år eller alt. Grafen bruker daglige, ukentlige eller månedlige kurser etter hvor lang perioden er. Punktene markerer kjøp og salg. Ved salg fjernes det du betalte for de solgte aksjene etter FIFU. For ESPP brukes 15 % rabatt der betalt pris mangler, og RSU regnes uten kontantutlegg. Utbytte og skatt er ikke med. Velg **Enkel** for ett punkt per årsslutt. Nettleseren husker valget.
- Under **Oversikt** kan du åpne en forklaring av avkastningen og en oppsummering av endringen siden nyttår. Aksjekursbidraget måles med kjøpsdagens valuta. Valutabidraget inkluderer samspillet mellom kursene. Verdien av RSU ved mottak, rabatt, gebyrer og brutto utbytte vises separat når de inngår i resultatet.
- **Simuler salg** regner på en kopi av porteføljen. Sammenlign et salg før og etter nyttår med lik pris, valutakurs og kurtasje. Du velger datoer, antatt skjermingsrente og om annonserte fremtidige utbytter skal med. Ukjente utbytter er utelatt. Utbytter med passert ex-dato tas med. Sammenligningen gjelder selve salget, med antatt full utnyttelse av eventuelt tapsfradrag. Den inkluderer ingen skatt på utbytte, fremtidige kjøp eller kontroll av børsdager. Ved **Salg nå** viser **Gevinst og tap per kjøp** hvordan den valgte prisen slår ut for hvert kjøp du eier, både mot det du betalte og for skatten. Under den laveste kursgrensen gir kjøpet tap. Over den høyeste gir det skatt. Mellom dem dekker ubrukt skjerming gevinsten.

## Kjør fra kildekoden

Bruk Node.js 26 LTS og npm. Med nvm kan du kjøre `nvm install` fra prosjektmappen for å bruke samme hovedversjon som GitHub Actions (`.nvmrc`). Kjør kommandoene fra mappen som inneholder `package.json`.

`npm run typecheck` kjører TypeScript 7 for TypeScript-filene og `vue-tsc` for Vue-komponentene. Sistnevnte trenger fortsatt TypeScript 6-API-et, så begge versjonene er installert.

Testene bruker normalt 26. desember 2026 som fast referansedato, slik at historiske testdata ikke endrer betydning ved nyttår. Egne regresjonstester overstyrer datoen for å kontrollere årsskifter og manglende satser.

```sh
npm ci
npm run dev
```

Bruk adressen Vite skriver ut. For å bygge distribusjonsfilene kjører du følgende.

```sh
npm run check
npm run preview
```

- `dist/` er nettstedet. Relative stier fungerer også når repoet ligger under en undermappe.
- `artifacts/ACN-Skatt.html` er én komplett frakoblet versjon med ikoner, skrifter og fellesdata. Åpne den med dobbeltklikk. Den må byttes ut for å få nye fellesdata. Bruk samme private porteføljefil i nyere versjoner.
- Produksjonsbygget avviser nettverkskall fra appen med Content Security Policy. Vanlig sideinnlasting henter statiske filer. Lenker til ekstern dokumentasjon åpnes på ditt initiativ. Utviklingsserveren har Vites vanlige direkteoppdatering.

## Deployment og GitHub Actions

### Hva GitHub Actions gjør

| Hendelse                        | Resultat                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------- |
| Push til `main`                 | Bygger, tester og publiserer med fellesdataene i repoet.                     |
| Pull request                    | Bygger og tester endringene uten å publisere.                                |
| Tirsdag til lørdag kl. 05.27 UTC | Forsøker å oppdatere fellesdata, validerer og bygger fra den nye revisjonen. |
| Manuell kjøring på `main`       | Du velger om fellesdata skal oppdateres før bygging.                         |

`build` bruker Node.js fra `.nvmrc` og `npm ci`. Kommandoen `npm run check` kontrollerer formatering og fellesdata, kjører enhetstester og typesjekk og bygger begge utgaver. Deretter kjører Playwright nettlesertestene i Chromium. `deploy` publiserer innholdet i `dist/`. Du finner også HTML-filen i **Artifacts → ACN-Skatt-offline** i den aktuelle kjøringen. GitHub mottar ingen porteføljefiler fra appen.

Bare `refresh` ber om `contents: write` med GitHubs innebygde token. Den installerer ingen npm-pakker. Jobben lagrer endringer i `data/acn.json`, `data/acn-history.json`, `data/usd.json`, `data/renter.json`, `data/utbytter.json` og `data/status.json`. Du trenger ingen egne API-nøkler for denne arbeidsflyten. Kjør `git pull --ff-only` før du starter lokale endringer, siden oppdateringene kan ha lagt til nye commits. Kjøringene følger dagen etter hver amerikanske handelsdag, fordi skriptet hopper over kurser fra inneværende dato. Lørdagens kjøring henter dermed fredagens sluttkurs. Hvis reglene for `main` blokkerer direkte skriving, kan du kjøre `npm run data:update` lokalt og sende endringene i `data/` i en pull request. GitHub [kan deaktivere planlagte kjøringer](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) etter 60 dager uten aktivitet i et offentlig repo.

### Vedlikehold og varsler

For e-post ved mislykkede kjøringer: Åpne [GitHubs varslingsinnstillinger](https://github.com/settings/notifications), velg **System → Actions → Email** og **Only notify for failed workflows**, og lagre. Ved [planlagte kjøringer](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs) går varselet normalt til den som opprettet arbeidsflyten, sist endret cron-uttrykket eller aktiverte arbeidsflyten på nytt.

**Kurser og satser → Oppdateringer** viser siste forsøk, vellykket kontroll og observasjon per kilde. Ved delvis svikt bevares tidligere tall for den aktuelle kilden. Se sammendraget i GitHub Actions og jobben `source-alert`, som får feilstatus også ved delvis svikt. Ved full svikt stopper publiseringen. Velg ønskede [varsler fra GitHub Actions](https://docs.github.com/en/subscriptions-and-notifications/how-tos/managing-github-actions-notifications) på GitHub-kontoen din. Appen sender ingen meldinger.

Velg **Last ned frakoblet versjon** nederst på startsiden eller ved versjonsnummeret nederst på sidene i nettappen. Du finner også nedlastingen under **Min portefølje**, **Kurser og satser** og i endringsloggen. Den lokale HTML-filen er allerede frakoblet og viser status i stedet. Du kan sette repository-variabelen `ACN_PUBLIC_URL` til den fulle HTTPS-adressen for Pages-nettstedet, inkludert eventuell undermappe. Da får den frakoblede filen en frivillig lenke tilbake til nettstedet. En frakoblet kopi kontakter aldri denne adressen på egen hånd. Ved lokalt bygg kan du angi `VITE_PUBLIC_URL`.

Versjonen hentes fra `package.json`. Behold 1.0.0 frem til lansering. Ved senere programutgivelser kan du bruke `npm version patch --no-git-tag-version` og oppdatere endringsloggen i `src/components/Version.vue` og oversettelsene i `src/locales/en.json`. Fellesdata og filformat versjoneres separat.

## Hva som lagres

- **Din private fil** i JSON-format (filversjon 1) inneholder kjøp, salg, flyttinger, bank, eventuelle egne priser, gebyr, kurs, inngangsverdi, notater og V2A-perioder per bank. Valgte kjøp ved delsalg, utelatte runder og manuell bankfordeling for et utbytte følger også med. Ingen fødselsnummer, kontonumre, ferdige resultater eller felleskurser er nødvendige. Uten passord er den lesbar JSON. Filer med passord bruker Web Cryptos AES-GCM og PBKDF2/SHA-256 med 600 000 iterasjoner og ferske tilfeldige verdier ved lagring. Mistet passord kan ikke gjenopprettes.
- **Bankfordeling for utbytte** (`dividendBanks`) trengs bare hvis utbetalingen kom fra en annen bank enn beholdningen rett før ex-datoen tilsier. I den sammensatte porteføljen sto alle 940 aksjer i UBS på dette tidspunktet. Fire ble flyttet til DNB før utbetalingen 14. februar 2025. UBS betalte utbytte for 936 aksjer og DNB for 4. Velg **Kildeskatt → Hvilken bank betalte utbyttet?** på utbetalingen for å registrere antall per bank. Bare UBS har V2A i eksemplet. Fordelingen påvirker kildeskatten for denne datoen og dermed anslått avkastning etter skatt. Brutto utbytte, skjerming og beholdning endres ikke. Velg **Valgt bankfordeling → Tilbakestill til før ex-dato** for å fjerne valget.
- **Manuell lagring er standard.** I Chrome og Edge på datamaskin kan du velge «Automatisk lagring i denne økten» og bekrefte lagring. Da overskrives den valgte filen ved endringer. Du kan slå av automatisk lagring fra menyen nederst i sidemenyen. Valget er av igjen når du åpner en fil. Ved oppdatering av samme fil sjekker appen om innholdet er endret siden sist. Lukk filen på én enhet før du fortsetter på en annen.
- **Nettleserutkast** er valgfritt og ukryptert i localStorage på gjeldende nettstedsopprinnelse. Et utkast kan bli tilgjengelig for andre sider med samme opprinnelse, også flere Pages-repoer under samme vertsnavn. Det anbefales å la dette være av på delt enhet eller opprinnelse. Standard er av. Fil med passord aktiverer aldri utkast. Innholdet i et åpent dokument finnes i minnet. Oppbevar private filer og utskrifter trygt.
- **Fellesdata** ligger i Git. Historiske rettelser kan endre resultater for gamle år. Arkiver årets PDF, aktuell programversjon, kvitteringer og en kopi av din private fil. Midlertidige endringer vises i appen og på årsutskriften, og forsvinner ved ny innlasting eller bytte av portefølje.

## Kontakt og ansvar

ACN Skatt er et selvstendig prosjekt laget av Simen Keiland Fondevik. Klikk på navnet i bunnteksten for å åpne en tom e-post i ditt eget e-postprogram. Adressen settes sammen først når du klikker. Dette begrenser enkel automatisk innsamling, men kan ikke garantere at adressen forblir ukjent. Appen legger ikke ved porteføljedata. Unngå å sende personlige filer eller skattetall når du ber om hjelp, med mindre du ønsker det.

Les **Ansvarsfraskrivelse** i bunnteksten eller ved tallene under **Skattemelding**. Appen er laget etter beste evne og brukes av utvikleren selv. Du må kontrollere opplysningene mot dine egne bilag og Skatteetatens veiledning.

## Skattemodell og avgrensninger

Beregningen er et kontrollgrunnlag for personlige skattytere bosatt i Norge. Den forutsetter hele ACN-aksjer, komplett historikk (eller at du starter med "blanke ark") og ordinære, direkte eide depoter. ASK, kapitalforsikring, selskapseie, gave/arv, inn- og utflytting, omorganisering, andre aksjeklasser og brøkdeler krever egen behandling. Ved historikk før Accenture plc i 2009 vises varsel. Før 2006 kreves dokumentert overgangsverdi. Appen fastsetter ikke kontinuitet, historisk RISK eller skatt ved det tidligere aksjebyttet.

Appen legger til grunn at retten til utbyttet er avklart på ex-datoen og bruker derfor denne datoen som standard for inntektsår og norsk skattesats. Dette er en modellforutsetning. Kontroller inntektsåret mot årsoppgaven og Skatteetatens veiledning, særlig hvis vedtaket ble gjort året før.

Begge metodene bruker beholdningen og bankfordelingen rett før ex-dato. Valutakurs, irsk kildeskatt, V2A og mottatt utbytte følger utbetalingsdatoen. Ved ex-dato i desember og utbetaling i januar kan utbyttet derfor stå i skattegrunnlaget for ett år og i kontantavkastningen for det neste. Mangler valutakursen, vises ikke et ferdig NOK-beløp. Ved bruk av utbetalingsdato får aksjer solgt i et tidligere år ikke ny skjerming, og bortfalt skjerming gjenbrukes ikke.

1. Inngangsverdi for ESPP foreslås som snitt av høy og lav ujustert kurs på kjøpsdagen eller forrige handelsdag, omregnet til NOK. Kontroller mot arbeidsgivers fordel ved erverv. Dokumentert NOK-verdi per aksje, inkludert kostnader, går foran beregnet verdi. Rabatten er kun med i separat illustrasjon av kontantavkastning.
2. Ordinære kjøp, reinvestering og utførte VEIP-kjøp bruker faktisk pris med kostnader. RSU er avgrenset til mottatte hele aksjer med dokumentert skattemessig inngangsverdi. Registrer faktiske salg som egne handler. Kontroller brutto eller netto leveranse og eventuelt salg til dekning av skatt før registrering. Lønn, vesting og kontantoppgjør beregnes ikke.
3. For aksjer i behold ved årsskiftet er årets skjerming (inngangsverdi per aksje + ubrukt fra før) × rente. Tidligere ubrukt pluss årets nye skjerming reduserer brutto utbytte per aksje. Resten følger den samme aksjen videre. Beregninger bruker Decimal.js med 40 signifikante sifre og avrundes for visning.
4. Salg bruker FIFU på tvers av bankene. Når bare deler av én kjøpsdato realiseres, kan du velge fordeling mellom kjøp på den datoen. Registreringsrekkefølge er standard. Registrer handler i riktig rekkefølge. Delsalg deler transjen. Tidligere ubrukt skjerming på solgte aksjer reduserer først utbytte og deretter positiv gevinst. Resterende skjerming bortfaller. Ingen ny skjerming på solgte aksjer. Flytting påvirker bare bankfordeling.
5. Formue er beholdning × ujustert sluttkurs ved årsskiftet × valutakurs 1. januar året etter, med siste oppgitte kurs i inntektsåret som reserve. Ingen verdsettingsrabatt eller oppjustering er trukket inn. Ved fridager brukes foregående observerte USD/NOK-kurs, maksimalt seks dager tilbake. Kontroller avvik fra årsoppgaven.
6. Irsk trekk anslås på brutto utbytte, med 20 % fra september 2009 til og med 2019 og 25 % fra 2020. Beløpet avrundes til cent per bank og utbetaling. Et registrert V2A-fritak gir anslått nulltrekk i angitt bank fra og med aktiveringsdatoen til og med utløpsdatoen. Appen foreslår 31. desember fem år etter aktiveringsåret. Fritaket gjelder normalt ut det femte året etter **utstedelsesåret**. Logg inn på [eCerts](https://ecerts.globetax.com/) for å kontrollere utløpsdatoen. Utbyttet fordeles etter bank rett før ex-datoen. Etter en flytting mellom ex-dato og utbetaling kan du fordele antallet manuelt på utbetalingsraden. Du kan også prøve V2A på én utbetaling bare for denne økten. Sammenlign med årsoppgavene.

## Slik leser du oversikten

- **Beholdning** viser antall, NOK eller USD over tid og siste kjente verdi. Den enkle grafen viser årsslutt og hittil i år. Aksjekurs og valutakurs står ved markedsverdien. Hold pekeren over spørsmålstegnet eller trykk på det for å se datoene.
- **Utbytte** viser brutto utbytte for hele eierperioden. Selskapets graf summerer utbetalinger per aksje per kalenderår fra 2005. Bytt til «Per utbetaling» for enkeltbeløp. Årsvalget på denne siden filtrerer bare tabellen. På «Kildeskatt» gjelder årsvalget både summer og tabell.
- **Før skatt uten ESPP-rabatt** viser hva du ville sittet igjen med om du hadde betalt full markedspris for ESPP-aksjene da du kjøpte dem. Markedsverdi i dag, tidligere salg etter kostnader og brutto utbytte inngår. Andre typer kjøp er uendret.
- **Før skatt med ESPP-rabatt** tar med rabatten én gang. Vi bruker registrert betaling der den finnes, ellers 15 % rabatt. Gebyrene er de samme i begge sammenligningene. RSU antas mottatt uten kontantutlegg. Ved manglende markedspris utelates sammenligningen. For porteføljer uten ESPP vises ett beløp før skatt.
- **Etter skatt ved salg nå** bruker resultatet med rabatt og forutsetter at du selger alle gjenværende aksjer til siste kjente kurs uten nye gebyrer. Anslått irsk trekk, norsk skatt på utbytte etter skjerming og skatt på gevinst trekkes fra. Lavere skatt fra tap legges til. Vi forutsetter full utnyttelse av tapsfradragene. Skatt og tapsfradrag på tidligere salg er et eget valg. Skatt på lønnsfordeler, eventuell kostnad for V2A og norsk kreditfradrag inngår ikke.
- **Skjerming og tap** beregnes på hver aksje. Ved tenkt salg reduserer tidligere ubrukt skjerming først årets utbytte og deretter eventuell gevinst på samme aksje. Resten faller bort. Full markedsverdi ved erverv er utgangspunktet for skattemessig inngangsverdi ved ESPP. Selv med positiv totalavkastning etter rabatt og utbytte kan noen kjøp gi fradragsberettigede tap. Hvis skattereduksjonen på tap overstiger anslått skatt, blir resultatet etter skatt høyere. Åpne «Vis regnestykket» for fordelingen.
- **Satser** følger ordinære norske satser for personlige aksjonærer til og med 2027. Anslaget viderefører den siste satsen for senere år til koden oppdateres. For 2022 fordeles skattepliktig utbytte per deltransje forholdsmessig mellom periodene før og fra 6. oktober etter brutto utbytte i NOK. Avkastningsanslagene endrer ingen felt i «Skattemelding».

Les mer hos [Skatteetaten om aksjonærmodellen](https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/aksjer-og-verdipapirer/om/aksjonarmodellen/), [skjermingsreglene](https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/aksjer-og-verdipapirer/om/skatteregler-for-gevinsttap-ved-realisasjoner-og-aksjeutbytte/), [utenlandske aksjer](https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/aksjer-og-verdipapirer/om/utenlandske-aksjer-og-andre-finansprodukter/), [valuta](https://www.skatteetaten.no/person/til-fra-norge/fra/omregning-av-utenlandsk-valuta-til-norske-kroner/) og [Irish Revenue om V2A](https://www.revenue.ie/en/companies-and-charities/dividend-withholding-tax/exemptions-for-non-residents.aspx). Appen inneholder flere direkte kildelenker.

## Utvikling og vedlikehold

| Fil                                                | Innhold                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| `src/lib/engine.ts`                                | År, deltransjer, utbytter, salg og skjerming                       |
| `src/lib/reportFields.ts`                          | Felles felt for skattemeldingen og kortet på oversikten            |
| `src/lib/estimates.ts`                             | Utbyttehistorikk, irsk kildeskatt og avkastning etter skatt        |
| `src/lib/model.ts`                                 | Datoer, validering, kursoppslag og midlertidige endringer          |
| `src/lib/inventory.ts`                             | Bankhistorikk og fordeling ved salg                                |
| `src/lib/scenarios.ts` og `src/lib/performance.ts` | Salgssimulering, avkastning og årsoppsummering                     |
| `src/lib/timeline.ts`                              | Markedsverdi og betalt beløp over tid                               |
| `src/lib/shortcuts.ts`                             | Hurtigtaster                                                       |
| `src/lib/i18n.ts` og `src/locales/en.json`         | Språkvalg og engelske oversettelser, med norske tekster som nøkler |
| `scripts/status.mjs` og `scripts/manual.mjs`       | Endringslogg for fellesdata og jobbsammendrag                      |
| `src/lib/excel.ts`                                 | Lokal lesing av XLSX, CSV og innlimte kjøp                         |
| `src/lib/diagnostics.ts`                           | Filhjelp, eksempeldata og forklaring av JSON-felt                  |
| `src/lib/trace.ts`                                 | Detaljer basert på de samme postene som rapportene                 |
| `src/lib/files.ts` og `src/state.ts`               | Filformat, lagring, kryptering og brukerens økt                    |
| `src/components/`                                  | Dialoger, tabeller, grafikk og rapport                             |
| `scripts/update.mjs`                               | Fellesdata fra eksterne kilder                                     |
| `scripts/check.mjs`                                | Integritetskontroll av fellesdata                                  |
| `scripts/offline.mjs`                              | Frakoblet utgave, lisensinformasjon og nettleserpolicy             |

```sh
npm run data:update
npm run data:check
npm run check
npx playwright install chromium --only-shell
npm run test:e2e
```

`npm run check` sjekker formatering og data, kjører enhetstester og typekontroll og bygger begge utgavene. Nettlesertestene kjøres etter bygging. Én frivillig test krever miljøvariabelen `ACN_EXCEL` med absolutt filsti til en lokal testarbeidsbok utenfor repoet. Ikke last opp noen personlig fil til GitHub, heller ikke som testressurs. Bruk kun syntetiske data i delte tester. Den simulerte filvelgeren tester skriveflyt og konflikter, mens nedlasting og import bruker nettleserens reelle filformat.

Testene bruker Chromium som standard. Du kan også kjøre dem med WebKit ved å installere nettleseren med «npx playwright install webkit» og sette miljøvariabelen ACN_BROWSER til webkit før du kjører «npm run test:e2e».

Se [data/README.md](data/README.md) for kilder, oppdatering og begrensninger for fellesdata.
