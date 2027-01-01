# Fellesdata for Accenture

Denne mappen inneholder bare felles referanseverdier. Alle datoer er kalenderdatoer i ISO-format. USD og NOK er beløp per enhet. Skjermingsrenten er prosent, slik at 3,6 prosent lagres som 3.6.

## Kilder og utgangspunkt

| Fil                | Første leveranse                                                                                               | Kilder                                                                                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usd.json`         | 6 292 daglige observasjoner fra januar 2002 til 23. desember 2026                                              | [Norges Bank, serie EXR/B.USD.NOK.SP](https://data.norges-bank.no/api/data/EXR/B.USD.NOK.SP?format=csv&startPeriod=2002-01-01&locale=en)                                                                                                                                |
| `acn.json`         | 50 kjøpsrunder til november 2026, siste handelsdag per avsluttet år og én markedsobservasjon 24. desember 2026 | [ACN, kursserie fra Yahoo Finance](https://finance.yahoo.com/quote/ACN/history/). Ujusterte high, low og close i USD, avrundet til cent. Kun utvalgte dager følger med i denne filen.                                                                                   |
| `acn-history.json` | 6 286 daglige sluttkurser fra januar 2002 til 24. desember 2026                                                | Samme kursserie fra Yahoo Finance. Ujustert for utbytte, avrundet til cent.                                                                                                                                                                                             |
| `renter.json`      | 20 historiske aksjonærrenter fra 2006 til 2025                                                                 | [Skatteetaten](https://www.skatteetaten.no/satser/skjermingsrente-for-aksjer-og-enkeltpersonforetak/), eldre satser lagt inn manuelt. Se også [historiske satser i Skattehåndboken](https://cdn.innocode.digital/skatt/uploads/2022/03/Skattehandboka_2021-2022v2.pdf). |
| `utbytter.json`    | 54 utdelinger fra 2005, inkludert én annonsert med betaling i februar 2027                                     | [Accenture Investor Relations](https://investor.accenture.com/stock-information/dividend-history), [Digrin](https://www.digrin.com/stocks/detail/ACN/), [Stock Analysis](https://stockanalysis.com/stocks/acn/dividend/) og historiske utbyttehendelser i ACN-serien.   |

Grunnlaget ble satt sammen 25. desember 2026. Hver oppdatering kan flytte dekningsdatoene. Sjekk mot oppgjørsbilag før bruk. Kildene kan avvike fra hverandre, bli forsinket eller endre format. De er uavhengige av appen. Undersøk leverandørenes gjeldende vilkår før du deler eller publiserer kurser og historikk. At et endepunkt svarer uten nøkkel er ingen rettighetsavklaring.

### Kurser

Kurs per ESPP-runde er (høy + lav) / 2. Dette samsvarer med planens markedsverdibegrep og er kontrollert mot tilgjengelige rapporterte kjøpspriser etter rabatt. Se [ESPP, vedlegg B](https://www.sec.gov/Archives/edgar/data/1467373/000146737323000396/acn_courtesy-pdf.pdf#page=150) og årsvedleggene for [2018](https://www.sec.gov/Archives/edgar/data/1467373/000146737318000318/acn831201810-kexhibit991.htm), [2021](https://www.sec.gov/Archives/edgar/data/1467373/000146737321000229/a831202110-kexhibit991.htm), [2023](https://www.sec.gov/Archives/edgar/data/1467373/000146737323000324/a831202310-kexhibit991.htm) og [2026](https://www.sec.gov/Archives/edgar/data/1467373/000146737326000049/a831202610-kexhibit991.htm). Hvis arbeidsgiver brukte annen dokumentert verdi ved beskatning, bruk feltet «Dokumentert inngangsverdi per aksje» på den aktuelle transjen.

`acn-history.json` inneholder ujustert sluttkurs for hver handelsdag og brukes bare i den detaljerte grafen på Oversikt. Skatteberegningene bruker fortsatt `acn.json`. Kontrollen krever at historikken er uten hull, slutter på samme dag som `latest` og stemmer med ESPP- og årssluttkursene innenfor 1 prosent. Avviker kilden mer enn dette fra lagret historikk, for eksempel etter en aksjesplitt, beholdes alle gamle aksjekurser til avviket er vurdert. Dagskursene føres ikke i endringsloggen.

Første oppdatering etter nyttår krever sluttkursen fra 31. desember, eller fredagen før hvis datoen faller i en helg. Den venter ikke på en handel i det nye året. Mangler forventet kurs, beholdes tidligere data og kilden varsles for kontroll. Ved ekstraordinær børsstenging må datoen kontrolleres manuelt. Skjermingsrenten hentes først når Skatteetaten har fastsatt den; manglende rente erstattes ikke med fjorårets sats.

Kjøpsdato velges blant 1. mai og 1. november fra og med 2003, samt to historiske datoer i 2002. Se [historisk plandokument](https://www.sec.gov/Archives/edgar/data/1134538/000095013703006049/c80848exv99w3.htm). Kjøpsdato kan være en helgedag selv om kursen gjelder foregående fredag. Valuta beregnes separat. USD/NOK brukes direkte hvis den finnes. Bare helg og kjente norske fridager gir tilbakefall til tidligere valutakurs. Kontroller de viste kursdatoene ved avvik.

### Utbytte

`declared` er hentet fra selskapets historikktabell og lagres som kildeinformasjon. Det er funnet enkelte datoforskjeller mot andre publikasjoner. Hver utdeling har `ex`, `pay` og `usd` per aksje. Datoene må følge `declared ≤ ex ≤ pay`, men kan ligge i forskjellige år. Beholdningen bestemmes rett før `ex`. Inntektsår og norsk sats følger normalt `ex`, alternativt `pay`. Valutakurs, V2A og mottatt utbytte følger alltid `pay`.

Eldre data krever særskilt kontroll. Enkelte kilder har duplikater og feilplasserte desimaler. Historiske doble rader er kontrollert mot øvrige kilder. De to utdelingene i november 2011 og mai 2012 bruker 0,675 USD per aksje selv om selskapets oversikt viser 0,68. Antall historiske utdelinger kontrolleres mot kjent frekvens én gang per år fra 2005, halvårlig fra 2010 og kvartalsvis fra 2020. Dette er et varselsignal, ingen garanti for fullstendighet.

## Oppdatering og feilsøking

- `npm run data:update` kjører i Node.js. Ingen portefølje blir lest. Den henter valutaserien, nyeste publiserte aksjonærrente, utvalgte ACN-kurser og nye utbytter. En ny utdeling krever match mellom satsen i Accentures historikktabell og en entydig ex- og betalingsdato hos Digrin.
- Nettstedene kan endre HTML, stenge tilgangen eller begrense hvor ofte man kan spørre. Ved feil beholdes tidligere versjon for berørt kilde. Se «Warnings» i Actions. `npm run data:update -- --strict` gir feilkode også ved delvis svikt. Se gjennom `git diff -- data` før du godkjenner endringer du har kjørt lokalt.
- Historiske data overskrives normalt ikke av oppdatereren. Kontroller avvik i bilag og primærkilde før en permanent rettelse i fellesdata. Lag en separat, sporbar commit. Kjør `npm run check` etterpå. Grunnlaget er også validert før publisering.
- Mangler et felles tall ved utfylling, velger brukeren «Kurser og satser → Legg inn verdi» eller blyanten ved en eksisterende rad. Midlertidige verdier merkes og tas med i utskriften. Den personlige filen vil fortsatt bruke fellesdata ved neste åpning. Bare dokumenterte, personlige avvik legges fast i den enkelte transaksjonen.

### Fellesdata og kildehistorikk

`status.json` inneholder siste observasjon og antall påfølgende feil per kilde. En vellykket sjekk uten nye tall oppdaterer bare kontrolltidspunktet. Historikken omfatter de 100 siste oppdateringene som endret verdier. Ved delvis svikt vises en egen jobb med feilstatus i Actions. Alle fire kildene må svikte for at en vanlig oppdatering skal avbrytes helt. Kjør med `--strict` for å kreve at alle lykkes.

Ved manuell rettelse av historiske tall kan du kjøre `npm run data:log` i Git-prosjektet før du committer. Kommandoen sammenligner med HEAD, kontrollerer datasettet og bygger historikken på nytt fra siste commit. Kjør manuelle rettelser og automatisk oppdatering i separate commits. Loggen viser valutakurser, gjennomsnitt på ESPP-datoer, årssluttkurser, siste ACN-kurs, renter og utbyttebeløp. Full versjonshistorikk, inkludert endringer av kildedatoer, finnes i Git.

Oversikt varsler når ACN-kurs eller USD/NOK er mer enn åtte dager gammel, eller fjorårets rente mangler etter januar. År med fullstendig beregningsgrunnlag vises separat. Oversikt, Simuler salg og den automatiske oppdateringen varsler hvis det er mer enn 110 dager siden siste registrerte utbetaling. Fremtidige utbetalinger teller ikke. Dette er et varsel om et mulig hull, ikke en kontroll av hver enkelt utbetaling.
