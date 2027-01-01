<script setup lang="ts">
import FieldGuide from './FieldGuide.vue'
import Creator from './Creator.vue'
import FileExample from './FileExample.vue'
import { tr, translatedLabels } from '../lib/i18n'

import { ref, computed } from 'vue'
import { Pencil, Plus, Undo2, ArrowUpRight } from '@lucide/vue'
import { changes, patch, data, page, gaps } from '../state'
import { date, fmt, market, money, labels, nowYear, lastFX, year } from '../lib/model'
import { help, sources } from '../lib/help'
import DataLog from './DataLog.vue'
import MissingValue from './MissingValue.vue'
import Help from './Help.vue'
import Methods from './Methods.vue'
const tabs = translatedLabels({
  espp: 'ESPP',
  div: 'Utbytter',
  rates: 'Skjermingsrenter',
  end: 'Årsslutt',
  fx: 'USD/NOK',
})
const tab = ref<keyof typeof tabs>('espp')
const priorYear = nowYear - 1
const otherGaps = computed(() => gaps.value.filter((gap) => gap.kind !== 'rates' || +gap.key !== priorYear))
const yr = ref(Math.min(nowYear, year(lastFX)))
const dates = computed(() =>
  Object.keys(data.value.fx)
    .filter((d) => year(d) === yr.value)
    .sort()
    .reverse(),
)
</script>
<template>
  <section class="stack" v-if="page === 'help'">
    <div class="card guide-card stack tight">
      <h2>{{ tr('Den komplette guiden til aksjer, skatt, skattemelding og Accenture-aksjer') }}</h2>
      <p>
        {{
          tr(
            'Dette er presentasjonen jeg holder hvert år i Accenture. Jeg starter med hva en aksje er, viser hvordan ESPP fungerer og går gjennom hvordan du regner ut skjermingsfradraget for hånd. Du får også se hvordan du fyller ut V2A-skjemaet og fører aksjene i skattemeldingen, steg for steg.',
          )
        }}
      </p>
      <div class="between wrap">
        <a href="https://guide.acnskatt.app" rel="noopener noreferrer" target="_blank">
          guide.acnskatt.app <ArrowUpRight />
        </a>
        <Creator guide>{{ tr('Send meg en e-post for å få en kalenderinvitasjon') }}</Creator>
      </div>
    </div>
    <div class="card stack">
      <h2>{{ tr('Fra første kjøp til skattemeldingen') }}</h2>
      <p>
        {{
          tr(
            'Velg «Legg til kjøp» for én handel. Du kan også fylle ut flere kjøp samtidig, importere fra den tidligere kalkulatoren eller lese en enkel Excel- eller CSV-fil med dato og antall aksjer. Legg deretter inn salg og andre handler. Velg inntektsår under «Skattemelding» og bruk «Vis beregning» for å kontrollere tallene. Husk å lagre porteføljen.',
          )
        }}
      </p>
      <details>
        <summary>{{ tr('Hva betyr feltene i JSON-filen?') }}</summary>
        <FieldGuide />
      </details>
      <details class="example-guide">
        <summary>{{ tr('Se og last ned eksempler på porteføljefiler') }}</summary>
        <FileExample />
      </details>
      <details v-for="(h, k) in help" :key="k">
        <summary>{{ tr(h[0]) }}</summary>
        <p v-for="p in h.slice(1)" :key="p">{{ tr(p) }}</p>
      </details>
    </div>
  </section>
  <section v-else class="stack">
    <div class="between wrap">
      <p>{{ tr('Felles tall for ACN. Klikk på blyanten for å prøve en endring.') }}</p>
      <button @click="patch(tab)"><Plus />{{ tr('Legg inn verdi') }}</button>
    </div>
    <MissingValue
      v-if="data.rates[priorYear] === undefined"
      :gap="{ kind: 'rates', key: String(priorYear) }"
    />
    <DataLog />
    <div class="card" v-if="otherGaps.length">
      <h3>{{ tr('Mangler i beregningene') }}</h3>
      <div class="flex wrap gap-top">
        <button class="small" v-for="g in otherGaps" :key="g.kind + g.key" @click="patch(g.kind, g.key)">
          {{ labels[g.kind] }} · {{ date(g.key) }} <Plus />
        </button>
      </div>
    </div>
    <Methods />
    <div v-if="changes.length" class="notice stack">
      <div class="between">
        <strong>{{ tr('Midlertidige verdier i denne økten') }}</strong><button
          class="small"
          @click="changes = []"
        >
          {{ tr('Nullstill alle') }}
        </button>
      </div>
      <div v-for="(c, i) in changes" :key="i" class="between">
        <span>{{ labels[c.kind] }} · {{ date(c.key) }} · {{ fmt(c.value, 6, 0) }}</span
        ><button class="small" @click="changes = changes.filter((_, j) => i !== j)">
          <Undo2 />{{ tr('Angre') }}
        </button>
      </div>
    </div>
    <div class="card">
      <div class="tabs" role="group" :aria-label="tr('Kurser og satser')">
        <button
          v-for="(v, k) in tabs"
          :key="k"
          :aria-pressed="tab === k"
          :class="{ active: tab === k }"
          @click="tab = k"
        >
          {{ v }}
        </button>
      </div>
      <template v-if="tab === 'fx'"
        ><div class="between">
          <p>{{ tr('Norges Bank til og med') }} {{ date(lastFX) }} <Help name="fx" /></p>
          <select class="fit" :aria-label="tr('Valutaår')" v-model="yr">
            <option v-for="i in nowYear - 2001" :key="i" :value="nowYear - i + 1">
              {{ nowYear - i + 1 }}
            </option>
          </select>
        </div></template
      >
      <p v-if="tab === 'espp'">
        {{
          tr(
            'Vanligvis snitt av høyeste og laveste kurs på handelsdagen. Siste kolonne viser verdien som brukes, i USD.',
          )
        }}
        <Help name="basis" />
      </p>
      <p v-if="tab === 'div'">
        {{ tr('Bruttobeløp per aksje. Også annonserte utbetalinger vises.') }} <Help name="payout" />
      </p>
      <p v-if="tab === 'rates'">
        {{ tr('Skjermingsrenten publiseres i januar etter inntektsåret.') }} <Help name="carry" />
      </p>
      <p v-if="tab === 'end'">
        {{ tr('Siste ujusterte sluttkurs ved hvert årsskifte. Siste observasjon i appen er') }}
        {{ money(data.latest.close) }} {{ tr('fra') }} {{ date(data.latest.date) }}.
      </p>
      <div class="scroll gap-top tall">
        <table v-if="tab === 'espp'">
          <thead>
            <tr>
              <th>{{ tr('Kjøpsdato') }}</th>
              <th>{{ tr('Handelsdag') }}</th>
              <th>{{ tr('Lav') }}</th>
              <th>{{ tr('Høy') }}</th>
              <th>{{ tr('Slutt') }}</th>
              <th>{{ tr('Brukt kurs') }}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="k in Object.keys(data.espp).sort().reverse()" :key="k">
              <td>{{ date(k) }}</td>
              <td>{{ date(data.espp[k].date) }}</td>
              <td>{{ money(data.espp[k].low) }}</td>
              <td>{{ money(data.espp[k].high) }}</td>
              <td>{{ money(data.espp[k].close) }}</td>
              <td>
                <strong>{{ money(market(data.espp[k])) }}</strong>
              </td>
              <td>
                <button class="icon" :aria-label="tr('Endre ') + k" @click="patch(tab, k)">
                  <Pencil />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <table v-if="tab === 'div'">
          <thead>
            <tr>
              <th>{{ tr('Vedtak') }}</th>
              <th>{{ tr('Ex-dato') }}</th>
              <th>{{ tr('Utbetaling') }}</th>
              <th>{{ tr('Per aksje') }}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in [...data.div].reverse()" :key="d.ex">
              <td>{{ date(d.declared) }}</td>
              <td>{{ date(d.ex) }}</td>
              <td>{{ date(d.pay) }}</td>
              <td>{{ money(d.usd) }}</td>
              <td>
                <button class="icon" :aria-label="tr('Endre ') + d.ex" @click="patch(tab, d.ex)">
                  <Pencil />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <table v-if="tab === 'end'">
          <thead>
            <tr>
              <th>{{ tr('År') }}</th>
              <th>{{ tr('Handelsdag') }}</th>
              <th>{{ tr('Sluttkurs') }}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="k in Object.keys(data.end).reverse()" :key="k">
              <td>{{ k }}</td>
              <td>{{ date(data.end[k].date) }}</td>
              <td>{{ money(data.end[k].close) }}</td>
              <td>
                <button class="icon" :aria-label="tr('Endre ') + k" @click="patch(tab, k)">
                  <Pencil />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <table v-if="tab === 'rates' || tab === 'fx'">
          <thead>
            <tr>
              <th>{{ tab === 'rates' ? tr('Inntektsår') : tr('Dato') }}</th>
              <th>{{ tabs[tab] }}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="k in tab === 'rates' ? Object.keys(data.rates).reverse() : dates" :key="k">
              <td>{{ date(k) }}</td>
              <td>{{ tab === 'rates' ? fmt(data.rates[k], 2) + ' %' : fmt(data.fx[k], 4) }}</td>
              <td>
                <button class="icon" :aria-label="tr('Endre ') + k" @click="patch(tab, k)">
                  <Pencil />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
  <div class="card gap-top">
    <h2>{{ tr('Kilder og dokumentasjon') }}</h2>
    <div class="sources">
      <a
        v-for="[title, org, url] in sources"
        :key="url"
        :href="url"
        rel="noopener noreferrer"
        target="_blank"
        ><span
          >{{ tr(title) }}<small>{{ tr(org) }}</small></span
        ><ArrowUpRight
      /></a>
    </div>
  </div>
  <div v-if="page === 'help'" class="card gap-top stack">
    <h2>{{ tr('Kildekode, bidrag og spørsmål') }}</h2>
    <p>
      {{
        tr(
          'Har du spørsmål eller forslag? Kontakt meg på Teams eller e-post, eller send en pull request på GitHub.',
        )
      }}
    </p>
    <div class="sources">
      <a href="https://github.com/simenkf/acn-skatt" rel="noopener noreferrer" target="_blank"
        ><span>{{ tr('Se kildekoden på GitHub') }}<small>simenkf/acn-skatt</small></span
        ><ArrowUpRight
      /></a>
      <Creator guide />
    </div>
  </div>
</template>
