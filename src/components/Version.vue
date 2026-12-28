<script setup lang="ts">
import { tr } from '../lib/i18n'
import { date } from '../lib/model'
import { lastChecked } from '../lib/freshness'
import { modal, close } from '../state'
import Dialog from './Dialog.vue'
import { Download, HardDrive } from '@lucide/vue'
const features = [
  [
    'Åpne og lagre',
    'Åpne eller slipp en JSON-fil, start tomt eller prøv demoen. Sammenlign ugyldige filer med et eksempel. Lagre manuelt, med valgfritt passord, lokalt utkast eller autolagring der det støttes. Angre og gjør om endringer. Hold pekeren over knappene for å se hurtigtastene.',
  ],
  [
    'Import og registrering',
    'Hent kjøp fra den tidligere kalkulatoren, en enkel Excel- eller CSV-fil eller utklippstavlen. Kontroller rader, mulige duplikater og manglende ESPP-runder.',
  ],
  [
    'Handler og banker',
    'Registrer ESPP, ordinære kjøp, reinvestering, RSU, VEIP, salg og flyttinger. Søk og filtrer, kontroller banksaldo og velg mellom kjøp fra samme dato ved delsalg.',
  ],
  [
    'Beholdning og avkastning',
    'Se antall aksjer og verdi i NOK eller USD over tid. Den detaljerte grafen sammenligner markedsverdien med det du betalte. Se årets endringer, bidrag fra kurs, valuta, rabatt, utbytte, gebyrer og tildelinger, og anslag før og etter skatt.',
  ],
  [
    'Skattemelding og skjerming',
    'Velg inntektsår, følg beregningene, kopier tall til skattemeldingen og skriv ut en kort eller detaljert rapport. Se skjerming per kjøp og per aksje gjennom alle år.',
  ],
  [
    'Utbytte og kildeskatt',
    'Se historikk og neste annonserte utbytte. Registrer V2A per bank, fordel utbetalinger etter flytting, prøv midlertidig fritak og last ned kalenderpåminnelser.',
  ],
  [
    'Simulering av salg',
    'Prøv et helt eller delvis salg uten å endre porteføljen. Se gevinst, tap og kursgrenser for hvert kjøp, og sammenlign oppgjør, skatt og skjerming før og etter årsskiftet.',
  ],
  [
    'Kurser og datakilder',
    'Se historikk, kildehenvisninger og varsler om gamle data. Prøv alternative beregningsmetoder og midlertidige verdier. Nettversjonen tilbyr en frakoblet kopi med fellesdata.',
  ],
  [
    'Språk og personvern',
    'Velg norsk eller engelsk og lyst eller mørkt tema. Åpne veiledningen og hjelpetekster underveis. Porteføljen behandles lokalt i nettleseren.',
  ],
]
const version = __VERSION__
const online = location.protocol.startsWith('http')
const site = /^https:\/\//.test(import.meta.env.VITE_PUBLIC_URL || '')
  ? import.meta.env.VITE_PUBLIC_URL
  : undefined
</script>
<template>
  <button class="link version" @click="modal = 'release'">ACN Skatt · {{ version }}</button>
  <a class="offline-link" v-if="online" href="./ACN-Skatt.html" download="ACN-Skatt.html"
    ><Download />{{ tr('Last ned frakoblet versjon') }}</a
  >
  <span v-else class="offline-label"><HardDrive />{{ tr('Frakoblet versjon') }}</span>
  <Dialog v-if="modal === 'release'" :title="tr('Endringslogg')" @dismiss="close">
    <div class="release-list">
      <h3>{{ tr('1.0.0 · Første utgave') }}</h3>
      <small>{{ tr('Fellesdata ·') }} {{ date(lastChecked) }}</small>
      <div class="release-info">
        <a v-if="online" href="./ACN-Skatt.html" download="ACN-Skatt.html"
          ><Download /> {{ tr('Last ned frakoblet versjon') }}</a
        >
        <template v-else
          ><p>
            {{
              tr('Du bruker allerede den frakoblede utgaven. Behold HTML-filen for å åpne appen uten nett.')
            }}
          </p>
          <a v-if="site" :href="site" target="_blank" rel="noopener noreferrer">{{
            tr('Finn nyeste versjon på nettstedet ↗')
          }}</a></template
        >
      </div>
      <section v-for="[heading, body] in features" :key="heading">
        <h4>{{ tr(heading) }}</h4>
        <p>{{ tr(body) }}</p>
      </section>
    </div>
  </Dialog>
</template>
