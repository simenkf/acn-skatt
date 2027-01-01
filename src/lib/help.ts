export const help = {
  basis: [
    'Inngangsverdi',
    'For ESPP bruker vi markedsverdien ved erverv. Forslaget er snittet av høyeste og laveste ACN-kurs på NYSE den dagen, eller siste handelsdag før. Kontroller mot fordelsberegningen fra arbeidsgiver. Dokumentert inngangsverdi i NOK per aksje går foran alle kursforslag og skal inkludere eventuelle kjøpskostnader.',
    'For ordinære kjøp, reinvestering og VEIP brukes faktisk kjøpspris pluss omkostninger. En eventuell ESPP-rabatt vises bare i oversikten. Den påvirker ikke skjermingen.',
  ],
  carry: [
    'Slik virker skjerming',
    'Du får årets skjerming på aksjene du eier ved utgangen av året. For hver aksje ganger vi inngangsverdi pluss ubrukt skjerming fra tidligere år med skjermingsrenten. Ubrukt skjerming legges så til årets nye fradrag.',
    'Har du 10 000 kr i inngangsverdi og 100 kr ubrukt, gir 2 % rente 202 kr i ny skjerming. Tilgjengelig blir 302 kr. De 100 kronene er med én gang, pluss 2 kr i ekstra skjerming.',
    'Fradraget reduserer først brutto utbytte på samme aksje. Ubrukt beløp følger aksjen videre.',
  ],
  fifo: [
    'Salg og FIFU',
    'Vi bruker først inn, først ut for alle dine direkte eide ACN-aksjer i samme aksjeklasse, på tvers av banker. Ved salg går tidligere ubrukt skjerming først mot aksjens utbytte, deretter mot positiv gevinst. Resten bortfaller. Du får ingen ny skjerming på aksjer du solgte i året.',
    'Du kan velge mellom kjøp på samme dato ved delsalg. Ellers bruker vi registreringsrekkefølgen. En flytting mellom dine egne ordinære depoter endrer bare bankfordelingen.',
  ],
  payout: [
    'Hvem får utbyttet?',
    'Aksjer du eier rett før ex-datoen gir rett til utbytte. Selger du på selve ex-datoen, beholder du retten. Kjøp samme dag gir ikke rett. Vi bruker brutto utbytte før eventuell kildeskatt. Reinvestering registreres som et eget kjøp.',
  ],
  fx: [
    'Fra dollar til kroner',
    'Appen bruker Norges Banks daglige valutakurser. På fridager brukes siste tilgjengelige observasjon, inntil seks kalenderdager tilbake. Sjekk datoen. Du kan legge inn en dokumentert transaksjonskurs på én handel eller prøve en midlertidig felles kurs.',
    'Formuesverdien beregnes med siste tilgjengelige sluttkurs ved årsskiftet og USD/NOK 1. januar året etter eller siste noterte kurs i inntektsåret, før eventuell verdsettingsrabatt.',
  ],
  tax: [
    'Kildeskatt og V2A',
    'Accenture plc er hjemmehørende i Irland. Registrer V2A for hver bank som har bekreftet fritak. Bostedsattesten gjelder normalt ut det femte året etter utstedelsesåret. Hvis banken aktiverte fritaket senere, må du kontrollere sluttdatoen mot attesten.',
    'Flyttet du aksjer mellom banker fra ex-dato til utbetaling? Appen bruker som standard banken der aksjene lå rett før ex-dato. Betalte en annen bank utbyttet, velger du «Hvilken bank betalte utbyttet?» på raden under Kildeskatt og fordeler antall aksjer etter bankbilagene. Dette lagres bare for den aktuelle utbetalingen.',
    'V2A-valg for én enkelt utbetaling varer bare i den åpne økten. Bekreft trekket mot bankens oppgave. Skjerming beregnes av brutto utbytte uansett hva som trekkes.',
  ],
  file: [
    'Slik tar du vare på tallene',
    'Lagre en .json-fil og åpne den igjen når du fortsetter eller bytter maskin. Filen inneholder transaksjoner, egne merknader, V2A-perioder og eventuelle valg av utbetalende bank. Felles kurser og beregninger følger programmet. Historiske tall kan endres når grunnlaget oppdateres. Lagre gjerne en PDF av hvert inntektsår.',
    'Manuell lagring er standard. I Chrome og Edge på datamaskin kan du slå på automatisk lagring for økten. Da erstattes innholdet i den valgte filen ved hver endring. I andre nettlesere laster du ned en ny versjon etter endringer. Ta sikkerhetskopi og unngå samtidig redigering på flere maskiner.',
  ],
  scope: [
    'Hvem passer dette for?',
    'For personlig skattyter bosatt i Norge med Accenture plc Class A (ACN) i ordinære, direkte eide depoter. Legg inn hele historikken fra alle banker. Hold ASK, fondskonto, selskapseie og andres aksjer utenfor. Sjekk forhåndsutfylte tall før innsending.',
    'RSU støttes som mottatte hele aksjer med dokumentert inngangsverdi. Registrer eventuelle faktiske salg separat. Tildelinger, kontantoppgjør, opptjening, lønnsbeskatning, brøkdeler, flytting over landegrenser, arv og aksjebytter beregnes ikke. Eldre beholdninger fra før omorganiseringen i 2009 krever manuell avstemming.',
  ],
} as const
export const rateUrl =
  'https://www.skatteetaten.no/satser/skjermingsrente-for-aksjer-og-enkeltpersonforetak/'
export const sources = [
  [
    'Skattesatser for aksjer',
    'Skatteetaten',
    'https://www.skatteetaten.no/satser/faktor-for-oppjustering-av-gevinsttap-eller-utbytte-pa-aksjer/',
  ],
  [
    'Irsk kildeskatt',
    'Irish Revenue',
    'https://www.revenue.ie/en/companies-and-charities/dividend-withholding-tax/index.aspx',
  ],
  [
    'Utenlandske aksjer',
    'Skatteetaten',
    'https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/aksjer-og-verdipapirer/om/utenlandske-aksjer-og-andre-finansprodukter/',
  ],
  [
    'Omregning til kroner',
    'Skatteetaten',
    'https://www.skatteetaten.no/person/til-fra-norge/fra/omregning-av-utenlandsk-valuta-til-norske-kroner/',
  ],
  [
    'Refusjon i Irland',
    'Irish Revenue',
    'https://www.revenue.ie/en/companies-and-charities/dividend-withholding-tax/refunds-for-non-residents.aspx',
  ],
  [
    'Aksjonærmodellen',
    'Skatteetaten',
    'https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/aksjer-og-verdipapirer/om/aksjonarmodellen/',
  ],
  [
    'Skjerming, gevinst og tap',
    'Skatteetaten',
    'https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/aksjer-og-verdipapirer/om/skatteregler-for-gevinsttap-ved-realisasjoner-og-aksjeutbytte/',
  ],
  [
    'Inngangsverdi for ansatte',
    'Skatte-ABC',
    'https://www.skatteetaten.no/rettskilder/type/handboker/skatte-abc/2024/a-5-aksjer--realisasjon/A-5.050/A-5.064/',
  ],
  [
    'FIFU-prinsippet',
    'Skatte-ABC',
    'https://oppslag.rettskilder.skatteetaten.no/rettskilder2/type/handboker/skatte-abc/gjeldende/skatteabc-A-5/skatteabc-A-5.050/skatteabc-A-5.067',
  ],
  ['Skjermingsrenter', 'Skatteetaten', rateUrl],
  ['Daglige valutakurser', 'Norges Bank', 'https://www.norges-bank.no/tema/Statistikk/Valutakurser/'],
  ['Utbytter og vedtak', 'Accenture', 'https://investor.accenture.com/stock-information/dividend-history'],
  ['Ex-datoer og utbetalingsdatoer', 'Digrin', 'https://www.digrin.com/stocks/detail/ACN/'],
  ['Historiske aksjekurser', 'Yahoo Finance', 'https://finance.yahoo.com/quote/ACN/history/'],
  [
    'Rapporterte ESPP-priser',
    'Accenture / SEC',
    'https://www.sec.gov/Archives/edgar/data/1467373/000146737326000049/a831202610-kexhibit991.htm',
  ],
  [
    'Fritak og skjema V2A',
    'Irish Revenue',
    'https://www.revenue.ie/en/companies-and-charities/dividend-withholding-tax/exemptions-for-non-residents.aspx',
  ],
  [
    'Norge og Irland, art. 10',
    'Skatteavtalen',
    'https://www.regjeringen.no/contentassets/95cc6167619d4b3b8e1cc3f0b20ba4cb/ireland.pdf',
  ],
]
