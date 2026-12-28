<script setup lang="ts">
import FieldGuide from './FieldGuide.vue'
import Creator from './Creator.vue'
import FileExample from './FileExample.vue'
import { tr, translatedLabels } from '../lib/i18n'
import { startTour } from '../lib/tour'

import { ref, computed } from 'vue'
import { Pencil, Plus, Undo2, ArrowUpRight } from '@lucide/vue'
import { book, changes, patch, data, page, reports, toast } from '../state'
import { date, fmt, market, money, labels, nowYear, lastFX, year } from '../lib/model'
import { help, sources } from '../lib/help'
import DataLog from './DataLog.vue'
import Help from './Help.vue'
const closeMode = computed(() => changes.value.some((c) => c.compare))
function toggleClose() {
  if (closeMode.value) {
    changes.value = changes.value.filter((c) => !c.compare)
    return
  }
  const days = new Set(book.value.trades.filter((t) => t.kind === 'espp' && !t.basis).map((t) => t.day))
  const extra = Array.from(days)
    .filter(
      (d) => data.value.espp[d]?.close && !changes.value.some((c) => c.kind === 'espp' && c.key === d),
    )
    .map((key) => ({ kind: 'espp' as const, key, value: data.value.espp[key].close, compare: true }))
  if (!extra.length) return toast(tr('Fant ingen ESPP-kjøp med en tilgjengelig sluttkurs uten egen verdi.'))
  changes.value = [...changes.value, ...extra]
  toast(tr('Sluttkurs brukes på ') + extra.length + tr(' kjøpsdatoer i denne økten.'))
}
const tabs = translatedLabels({
  espp: 'ESPP',
  div: 'Utbytter',
  rates: 'Skjermingsrenter',
  end: 'Årsslutt',
  fx: 'USD/NOK',
})
const tab = ref<keyof typeof tabs>('espp')
const yr = ref(nowYear)
const dates = computed(() =>
  Object.keys(data.value.fx)
    .filter((d) => year(d) === yr.value)
    .sort()
    .reverse(),
)
const gaps = computed(() => [
  ...new Map(reports.value.flatMap((y) => y.gaps.map((g) => [g.kind + g.key, g] as const))).values(),
])
</script>
<template>
  <section class="stack" v-if="page === 'help'">
    <div class="card stack">
      <div class="between wrap">
        <h2>{{ tr('Fra første kjøp til skattemeldingen') }}</h2>
        <button @click="startTour">{{ tr('Start omvisning') }}</button>
      </div>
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
    <DataLog />
    <div class="card" v-if="gaps.length">
      <h3>{{ tr('Mangler i beregningene') }}</h3>
      <div class="flex wrap gap-top">
        <button class="small" v-for="g in gaps" :key="g.kind + g.key" @click="patch(g.kind, g.key)">
          {{ labels[g.kind] }} · {{ date(g.key) }} <Plus />
        </button>
      </div>
    </div>
    <div class="card stack tight" v-if="tab === 'espp' && book.trades.length">
      <div class="between wrap">
        <h3>{{ tr('Sammenlign med sluttkurs') }}</h3>
        <button class="small" @click="toggleClose">
          {{ closeMode ? tr('Tilbake til markedsverdi') : tr('Prøv sluttkurs') }}
        </button>
      </div>
      <small>{{
        tr(
          'Bytt midlertidig fra snitt av høy og lav til sluttkurs for dine ESPP-kjøp. Egne verdier beholdes. Bruk dokumentert verdi ved rapportering.',
        )
      }}</small>
    </div>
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
        <span
          >{{ c.compare ? tr('Sluttkurs · ESPP') : labels[c.kind] }} · {{ date(c.key) }} ·
          {{ fmt(c.value, 6, 0) }}</span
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
