# ACN Skatt 1.0.0

Lokal aksjeoversikt på norsk og engelsk for personer som eier Accenture plc Class A (NYSE ACN) direkte. Vue 3, TypeScript og Vite. Kan kjøres som én HTML-fil eller deles via GitHub Pages. Ingen server, konto, API-nøkler, analytikk eller integrasjon mot UBS.

## Første gang

1. Åpne `ACN-Skatt.html` i en oppdatert nettleser på en datamaskin eller gå til nettstedet. Velg **Fortsett der du slapp** og finn JSON-filen fra ACN Skatt for å fortsette med en lagret portefølje. Velg **Utforsk demo** hvis du vil se appen med eksempeltall.
2. Velg **Start tom portefølje** for å føre egne handler. Under **Transaksjoner → Flere ESPP-kjøp samtidig** kan du angi antall per runde i UBS. Har du allerede en kjøpsliste, kan du velge en av de to importene på startsiden eller under **Transaksjoner**.
3. Legg inn alle andre kjøp og salg i samme aksjeklasse, også i andre direkte eide depoter. Registrer faktiske salg med pris og gebyr i USD. Legg inn interne flyttinger som «Flytting».
4. Velg **Lagre fil** og ta vare på den nyeste `.json`-filen i en privat mappe utenfor Git-prosjektet, for eksempel i iCloud Drive eller OneDrive. Når bare du har tilgang til mappen, er lagring uten passord enklest. Safari laster ned en ny kopi hver gang. Åpne siste versjon neste gang.
5. Velg **Skattemelding** og riktig år. Sammenlign med årsoppgaver og det som allerede står i skattemeldingen. Sjekk særlig beløp for norske banker, ansattefordeler og kildeskatt. Bruk «Skriv ut / PDF» til å dokumentere beregningen.

### Import av kjøp

- **Tidligere kalkulator** henter kjøpsdato, antall, ticker og eventuelt notat fra arket «Transjer» i den tidligere skjermingskalkulatoren.
- **Excel eller CSV** leser kolonne A (dato) og B (antall hele aksjer) i første ark av en `.xlsx` eller to kolonner i en `.csv`. Det er valgfritt med overskrifter. Før eksempelvis `01.05.2024;12` eller `2024-05-01,12`. Du kan også bruke tabulator. Skriv antall uten punktum eller komma, for eksempel `1000`. Hvis kalkulatoren ikke kan leses, kan du kopiere bare dato og antall til en slik fil.
- Kontroller radene før du bekrefter. Vanlige kjøpsrunder forhåndsvelges som ESPP i UBS. Datoer utenom rundene og mulige duplikater må velges manuelt. Bruk **Rediger type og bank** ved avvik. Oppgi pris eller dokumentert inngangsverdi når kjøpstypen krever det.

Importen foregår lokalt og leser også skjulte rader. Lagrede celleverdier brukes uten å kjøre formler. Salg, utbytter, kurser og gamle skjermingssaldoer importeres ikke.

**Kan ikke åpne JSON-filen?** Ved feil vises et eksempel ved siden av filen, med feltforklaringer og mulighet for å laste ned valgt eksempel. **Enkelt** viser to ESPP-kjøp. **Fullstendig** viser også de andre kjøpstypene, vanlig salg, delsalg med fordeling mellom kjøp fra samme dag, flytting, V2A, en utelatt kjøpsrunde og manuell fordeling av en utbetaling. Bruk snarveiene under eksemplet for å se de aktuelle linjene. Store filer vises som utdrag. Rett en kopi av originalen. Ved feil passord vises ikke porteføljeinnholdet. Du kan også slå opp alle feltene under **Brukerveiledning → Hva betyr feltene i JSON-filen?**

**Sammenligning med andre beregninger** ligger under «Kurser og satser → ESPP → Prøv sluttkurs». Det velger sluttkurs på de registrerte ESPP-datoene midlertidig. Ordinære kjøp og dokumenterte inngangsverdier beholdes. Sammenlign gjerne årene kronologisk i tabellen «Skjerming → Historikk i kroner». Sjekk den første transjen som avviker. Sammenlign handelsdag, kursgrunnlag, USD/NOK, utbyttesatser og avrunding. Sjekk tallene mot dokumentasjon fra arbeidsgiver og bank.

## Funksjoner i 1.0.0

- Klikk på versjonen på startsiden eller nederst på hver side for å lese endringsloggen. Bytt språk med **EN** eller **NO**. Nettleseren husker språk og tema hvis lokal lagring er tilgjengelig. Filen har samme format på begge språk.
- Slipp en JSON-fil på **Fortsett der du slapp** for å åpne en kopi. Nye nedlastinger får norsk dato og klokkeslett i filnavnet. Ved direkte oppdatering beholder filen navnet. Du kan angre og gjøre om opptil 30 endringer i den åpne porteføljen. En hel import teller som én endring. Angring oppdaterer også filen ved autolagring. Historikken slettes ved filbytte.
- **Transaksjoner → Lim inn kjøp** leser dato og antall per linje. Bruk for eksempel `01.05.2024 10`. Se etter mistenkelige verdier og mulige duplikater før du bekrefter. Manglende ESPP-runder mellom første og siste kjøp vises sammen med et eget forslag om siste runde. Trykk på **Deltok ikke** ved en kjent pause.
- Et bankvarsel gjelder første negative beholdning på en handelsdato. Det kan skyldes en glemt flytting. Bare banker med positiv saldo telles som aktive. Klikk på kjøpsdatoen under **Transaksjoner** eller **Skjerming** for å følge ett kjøp år for år. Du kan veksle mellom beløp per aksje og totalt per rad.
- **Vis beregning** åpner grunnlaget for utvalgte kort. På oversikten finner du knappen ved **Anslått ESPP-rabatt**. Velg **Flere detaljer** på skjermingskortet for å gå til **Skjerming**. Velg et beløp og åpne et kjøp eller en utbetaling for å se satsene, kildene og hva som er beregnet.
- **Skattemelding** tilbyr én side med nøkkeltall eller detaljert utskrift. Begge viser versjon, dato for fellesdata og eventuelle midlertidige valg. Bruk A4 med normal skalering.
- **Utbytte** viser kommende kunngjort betaling separat fra mottatte beløp. **Kildeskatt → Legg til V2A** lar deg velge bank, startdato og en eventuell annen sluttdato. Velg **Annen bank …** for å skrive inn et eget navn. Banken kan også velges når du registrerer kjøp. Velg 7, 14, 30, 60, 90 eller 180 dager og trykk **Påminnelse om fornyelse** ved perioden. Åpne `.ics`-filen i kalenderen din for å legge til påminnelsen. Har valgt påminnelsesdato passert, brukes dagens dato. En påminnelse vises i appen det siste året før utløp.
- Under **Oversikt** kan du åpne en forklaring av avkastningen og en oppsummering av endringen siden nyttår. Aksjekursbidraget måles med kjøpsdagens valuta. Valutabidraget inkluderer samspillet mellom kursene. Verdien av RSU ved mottak, rabatt, gebyrer og brutto utbytte vises separat når de inngår i resultatet.
- **Simuler salg** regner på en kopi av porteføljen. Sammenlign et salg før og etter nyttår med lik pris, valutakurs og kurtasje. Du velger datoer, antatt skjermingsrente og om annonserte fremtidige utbytter skal med. Ukjente utbytter er utelatt. Utbytter med passert ex-dato tas med. Sammenligningen gjelder selve salget, med antatt full utnyttelse av eventuelt tapsfradrag. Den inkluderer ingen skatt på utbytte, fremtidige kjøp eller kontroll av børsdager.

## Kjør fra kildekoden

Bruk Node.js 24 og npm. Kjør fra prosjektmappen som inneholder `package.json`.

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

## Publiser med GitHub Pages

### Før første push

1. Pakk ut hele arkivet. Bruk mappen `acn-skatt` med `package.json`, `.gitignore` og `.github/workflows/pages.yml` i roten. Sørg for at de skjulte filene blir med.
2. Opprett et tomt repo på GitHub med navnet `acn-skatt` og la README, lisens og .gitignore stå tomme. [GitHub Free støtter Pages fra offentlige repoer](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Et privat repo krever en plan som støtter Pages fra private repoer. Regn med at et publisert Pages-nettsted er offentlig selv om repoet er privat.
3. Hold porteføljefiler, regneark, kvitteringer og rapporter utenfor prosjektet. Kontroller `git status` før du committer. Avklar at du kan dele kursdataene i [data/README.md](data/README.md) med den tiltenkte målgruppen.
4. Vil du holde e-postadressen din ute av Git-historikken, kan du bruke [GitHubs noreply-adresse](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address). Kopier den fra **Settings → Emails** på GitHub-kontoen din. Kjør `git config user.email "DIN-NOREPLY-ADRESSE"` etter `git init` og før første commit. Dette gjelder bare dette repoet.

Bytt ut `BRUKERNAVN` med eieren av repoet. Kjør kommandoene fra prosjektmappen.

```sh
git init -b main
git add .
git status --short
git commit -m "Første versjon av ACN Skatt"
git remote add origin https://github.com/BRUKERNAVN/acn-skatt.git
git push -u origin main
```

### Første publisering

1. Gå til **Settings → Pages → Build and deployment** i repoet. Sett **Source** til **GitHub Actions**. Arbeidsflyten er allerede definert i [pages.yml](.github/workflows/pages.yml). Hopp over forslag om å opprette en ny arbeidsflyt. Du trenger ingen egen `gh-pages`-gren eller lokalt bygg.
2. Se etter **ACN Skatt** under **Actions**. Første push kan ha rukket å starte publisering før Pages var aktivert. Hvis `deploy` allerede er grønn, åpner du lenken fra den jobben. Ellers velger du [Run workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), velger `main` og fjerner haken for **Hent ferske fellesdata før bygging**. Velg **Run workflow**. Da kan du teste akkurat de dataene som fulgte med ZIP-filen uavhengig av om eksterne kilder svarer.
3. Åpne nettstedet fra `deploy`, normalt `https://BRUKERNAVN.github.io/acn-skatt/`. Velg **Utforsk demo**, sjekk **Skattemelding**, og last ned den frakoblede utgaven fra bunnteksten. Prøv å åpne filen uten nett.
4. Når publiseringen fungerer, kan du kjøre samme arbeidsflyt med haken på. Sjekk sammendraget for resultatet fra hver datakilde.

### Hva GitHub Actions gjør

| Hendelse                        | Resultat                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------- |
| Push til `main`                 | Bygger, tester og publiserer med fellesdataene i repoet.                     |
| Pull request                    | Bygger og tester endringene uten å publisere.                                |
| Tirsdag og fredag kl. 05.27 UTC | Forsøker å oppdatere fellesdata, validerer og bygger fra den nye revisjonen. |
| Manuell kjøring på `main`       | Du velger om fellesdata skal oppdateres før bygging.                         |

`build` bruker Node.js 24 og `npm ci`. Kommandoen `npm run check` kontrollerer formatering og fellesdata, kjører enhetstester og typesjekk og bygger begge utgaver. Deretter kjører Playwright nettlesertestene i Chromium. `deploy` publiserer innholdet i `dist/`. Du finner også HTML-filen i **Artifacts → ACN-Skatt-offline** i den aktuelle kjøringen. GitHub mottar ingen porteføljefiler fra appen.

Bare `refresh` ber om `contents: write` med GitHubs innebygde token. Den installerer ingen npm-pakker. Jobben lagrer endringer i `data/acn.json`, `data/usd.json`, `data/renter.json`, `data/utbytter.json` og `data/status.json`. Du trenger ingen egne API-nøkler for denne arbeidsflyten. Kjør `git pull --ff-only` før du starter lokale endringer, siden oppdateringene kan ha lagt til nye commits. Hvis reglene for `main` blokkerer direkte skriving, kan du kjøre `npm run data:update` lokalt og sende endringene i `data/` i en pull request. GitHub [kan deaktivere planlagte kjøringer](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) etter 60 dager uten aktivitet i et offentlig repo.

### Eget domene med Cloudflare og GitHub Pages

Du kan bruke et domene hos Cloudflare og la GitHub Pages stå for webhotellet og HTTPS. Her bruker vi `acnskatt.app` som eksempel. Bytt ut navnet med domenet du eier. Vite bruker relative stier, så samme bygg fungerer både under en undermappe og på domenets rot.

1. Registrer domenet og kontroller at DNS-sonen er aktiv i Cloudflare. Hvis nettstedet allerede brukes, be brukerne lagre en oppdatert JSON-fil først. Valgfrie nettleserutkast er knyttet til den gamle nettadressen. Den private filen kan åpnes på begge adresser.
2. [Bekreft eierskapet hos GitHub](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages) under **Settings → Pages** på kontoen eller organisasjonen som eier repoet. Legg til domenet, opprett TXT-posten GitHub viser under **DNS → Records** hos Cloudflare og trykk **Verify** i GitHub. Behold TXT-posten.
3. Gå deretter til **repoets Settings → Pages → Custom domain**. Skriv `acnskatt.app` uten protokoll, skråstrek eller reponavn og trykk **Save**. Gjør dette før du peker trafikken mot GitHub. Du trenger ingen `CNAME`-fil med den inkluderte arbeidsflyten.
4. Legg inn følgende DNS-poster hos Cloudflare. Velg **DNS only** (grå sky) for hver av dem. Erstatt `BRUKERNAVN` med brukeren eller organisasjonen som eier repoet. Sjekk for motstridende poster på `@` og `www`. Unngå jokertegn.

| Type  | Navn  | Verdi                  |
| ----- | ----- | ---------------------- |
| A     | `@`   | `185.199.108.153`      |
| A     | `@`   | `185.199.109.153`      |
| A     | `@`   | `185.199.110.153`      |
| A     | `@`   | `185.199.111.153`      |
| CNAME | `www` | `BRUKERNAVN.github.io` |

5. Vent til GitHub har verifisert DNS og gjort sertifikatet klart. Velg **Enforce HTTPS** i repoets Pages-innstillinger når valget er tilgjengelig. Det kan ta opptil 24 timer. [Nettlesere krever HTTPS for .app](https://www.cloudflare.com/application-services/products/registrar/buy-app-domains/). Test både rotadressen og `www` før du deler lenken. Se [GitHubs DNS-instruksjoner](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) og [Cloudflares proxyinnstillinger](https://developers.cloudflare.com/dns/proxy-status/).
6. For å få en lenke til nyeste utgave i den frakoblede appen, legg til [repository-variabelen](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables) `ACN_PUBLIC_URL` under **Settings → Secrets and variables → Actions → Variables → New repository variable**. Bruk `https://acnskatt.app/` eller den fulle Pages-adressen med undermappe. Kjør arbeidsflyten på nytt uten dataoppdatering. Dette er valgfritt og endrer bare lenken i nye bygg.

### Vedlikehold og varsler

**Kurser og satser → Oppdateringer** viser siste forsøk, vellykket kontroll og observasjon per kilde. Ved delvis svikt bevares tidligere tall for den aktuelle kilden. Se sammendraget i GitHub Actions og jobben `source-alert`, som får feilstatus også ved delvis svikt. Ved full svikt stopper publiseringen. Velg ønskede [varsler fra GitHub Actions](https://docs.github.com/en/subscriptions-and-notifications/how-tos/managing-github-actions-notifications) på GitHub-kontoen din. Appen sender ingen meldinger.

Velg **Last ned frakoblet versjon** nederst på startsiden eller ved versjonsnummeret nederst på sidene i nettappen. Du finner også nedlastingen under **Min portefølje**, **Kurser og satser** og i endringsloggen. Den lokale HTML-filen er allerede frakoblet og viser status i stedet. Du kan sette repository-variabelen `ACN_PUBLIC_URL` til den fulle HTTPS-adressen for Pages-nettstedet, inkludert eventuell undermappe. Da får den frakoblede filen en frivillig lenke tilbake til nettstedet. En frakoblet kopi kontakter aldri denne adressen på egen hånd. Ved lokalt bygg kan du angi `VITE_PUBLIC_URL`.

Versjonen hentes fra `package.json`. Behold 1.0.0 frem til lansering. Ved senere programutgivelser kan du bruke `npm version patch --no-git-tag-version` og oppdatere endringsloggen i `src/components/Version.vue` og oversettelsene i `src/locales/en.json`. Fellesdata og filformat versjoneres separat.

## Hva som lagres

- **Din private fil** i JSON-format (filversjon 1) inneholder kjøp, salg, flyttinger, bank, eventuelle egne priser, gebyr, kurs, inngangsverdi, notater og V2A-perioder per bank. Valgte kjøp ved delsalg, utelatte runder og manuell bankfordeling for et utbytte følger også med. Ingen fødselsnummer, kontonumre, ferdige resultater eller felleskurser er nødvendige. Uten passord er den lesbar JSON. Filer med passord bruker Web Cryptos AES-GCM og PBKDF2/SHA-256 med 600 000 iterasjoner og ferske tilfeldige verdier ved lagring. Mistet passord kan ikke gjenopprettes.
- **Bankfordeling for utbytte** (`dividendBanks`) trengs bare hvis utbetalingen kom fra en annen bank enn beholdningen rett før ex-datoen tilsier. I det fullstendige eksemplet sto alle 10 aksjer i UBS på dette tidspunktet. Fire ble flyttet til DNB før utbetaling 14. februar 2025. Bilagene viste utbytte for 6 hos UBS og 4 hos DNB. Velg **Kildeskatt → Hvilken bank betalte utbyttet?** på utbetalingen for å registrere antall per bank. Bare UBS har V2A i eksemplet. Fordelingen påvirker kildeskatten for denne datoen og dermed anslått avkastning etter skatt. Brutto utbytte, skjerming og beholdning endres ikke. Velg **Valgt bankfordeling → Tilbakestill til før ex-dato** for å fjerne valget.
- **Manuell lagring er standard.** I Chrome og Edge på datamaskin kan du velge «Automatisk lagring i denne økten» og bekrefte lagring. Da overskrives den valgte filen ved endringer. Du kan slå av automatisk lagring fra menyen nederst i sidemenyen. Valget er av igjen når du åpner en fil. Ved oppdatering av samme fil sjekker appen om innholdet er endret siden sist. Lukk filen på én enhet før du fortsetter på en annen.
- **Nettleserutkast** er valgfritt og ukryptert i localStorage på gjeldende nettstedsopprinnelse. Et utkast kan bli tilgjengelig for andre sider med samme opprinnelse, også flere Pages-repoer under samme vertsnavn. Det anbefales å la dette være av på delt enhet eller opprinnelse. Standard er av. Fil med passord aktiverer aldri utkast. Innholdet i et åpent dokument finnes i minnet. Oppbevar private filer og utskrifter trygt.
- **Fellesdata** ligger i Git. Historiske rettelser kan endre resultater for gamle år. Arkiver årets PDF, aktuell programversjon, kvitteringer og en kopi av din private fil. Midlertidige endringer vises i appen og på årsutskriften, og forsvinner ved ny innlasting eller bytte av portefølje.

## Kontakt og ansvar

ACN Skatt er et selvstendig prosjekt laget av Simen Keiland Fondevik. Klikk på navnet i bunnteksten for å åpne en tom e-post i ditt eget e-postprogram. Adressen settes sammen først når du klikker. Dette begrenser enkel automatisk innsamling, men kan ikke garantere at adressen forblir ukjent. Appen legger ikke ved porteføljedata. Unngå å sende personlige filer eller skattetall når du ber om hjelp.

Les **Ansvarsfraskrivelse** i bunnteksten eller ved tallene under **Skattemelding**. Appen er laget etter beste evne og brukes av utvikleren selv. Du må kontrollere opplysningene mot dine egne bilag og Skatteetatens veiledning.

## Skattemodell og avgrensninger

Beregningen er et kontrollgrunnlag for personlige skattytere bosatt i Norge. Den forutsetter hele ACN-aksjer, komplett historikk og ordinære, direkte eide depoter. ASK, kapitalforsikring, selskapseie, gave/arv, inn- og utflytting, omorganisering, andre aksjeklasser og brøkdeler krever egen behandling. Ved historikk før Accenture plc i 2009 vises varsel. Før 2006 kreves dokumentert overgangsverdi. Appen fastsetter ikke kontinuitet, historisk RISK eller skatt ved det tidligere aksjebyttet.

Appen bruker beholdningen rett før ex-dagen. Utbetalingsdatoen bestemmer valutakurs og hvilket år beløpet vises i. Modellen forutsetter at ex-dato og betaling faller i samme kalenderår.

1. Inngangsverdi for ESPP foreslås som snitt av høy og lav ujustert kurs på kjøpsdagen eller forrige handelsdag, omregnet til NOK. Kontroller mot arbeidsgivers fordel ved erverv. Dokumentert NOK-verdi per aksje, inkludert kostnader, går foran beregnet verdi. Rabatten er kun med i separat illustrasjon av kontantavkastning.
2. Ordinære kjøp, reinvestering og utførte VEIP-kjøp bruker faktisk pris med kostnader. RSU er avgrenset til mottatte hele aksjer med dokumentert skattemessig inngangsverdi. Registrer faktiske salg som egne handler. Kontroller brutto eller netto leveranse og eventuelt salg til dekning av skatt før registrering. Lønn, vesting og kontantoppgjør beregnes ikke.
3. For aksjer i behold ved årsskiftet er årets skjerming (inngangsverdi per aksje + ubrukt fra før) × rente. Tidligere ubrukt pluss årets nye skjerming reduserer brutto utbytte per aksje. Resten følger den samme aksjen videre. Beregninger bruker Decimal.js med 40 signifikante sifre og avrundes for visning.
4. Salg bruker FIFU på tvers av bankene. Når bare deler av én kjøpsdato realiseres, kan du velge fordeling mellom kjøp på den datoen. Registreringsrekkefølge er standard. Registrer handler i riktig rekkefølge. Delsalg deler transjen. Tidligere ubrukt skjerming på solgte aksjer reduserer først utbytte og deretter positiv gevinst. Resterende skjerming bortfaller. Ingen ny skjerming på solgte aksjer. Flytting påvirker bare bankfordeling.
5. Formue er beholdning × ujustert sluttkurs ved årsskiftet × valutakurs 1. januar året etter, med siste oppgitte kurs i inntektsåret som reserve. Ingen verdsettingsrabatt eller oppjustering er trukket inn. Ved fridager brukes foregående observerte USD/NOK-kurs, maksimalt seks dager tilbake. Kontroller avvik fra årsoppgaven.
6. Irsk trekk anslås på brutto utbytte, med 20 % fra september 2009 til og med 2019 og 25 % fra 2020. Beløpet avrundes til cent per bank og utbetaling. Et registrert V2A-fritak gir anslått nulltrekk i angitt bank fra og med aktiveringsdatoen til og med utløpsdatoen. Appen foreslår 31. desember i femte påfølgende år. Kontroller utløpsdatoen mot bostedsattesten, særlig hvis utstedelse og aktivering skjedde i ulike kalenderår. Bank er obligatorisk for hver periode. Utbyttet fordeles etter bank rett før ex-dagen. Etter en flytting mellom ex-dag og betaling kan du fordele antallet manuelt på utbetalingsraden. Sjekk registreringen i hver bank. Du kan også prøve V2A på én utbetaling bare for denne økten. Sammenlign med årsoppgavene.

## Slik leser du oversikten

- **Beholdning** viser antall, NOK eller USD ved årsslutt og siste kjente verdi i år. Aksjekurs og valutakurs står ved markedsverdien. Hold pekeren over spørsmålstegnet eller trykk på det for å se datoene.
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
| `src/lib/estimates.ts`                             | Utbyttehistorikk, irsk kildeskatt og avkastning etter skatt        |
| `src/lib/model.ts`                                 | Datoer, validering, kursoppslag og midlertidige endringer          |
| `src/lib/inventory.ts`                             | Bankhistorikk og fordeling ved salg                                |
| `src/lib/scenarios.ts` og `src/lib/performance.ts` | Salgssimulering, avkastning og årsoppsummering                     |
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
