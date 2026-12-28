<script setup lang="ts">
import Calculation from './Calculation.vue'
import { tr } from '../lib/i18n'
import { stale } from '../lib/freshness'
import { ref, computed } from 'vue'
import {
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  Layers,
  Coins,
  ChartNoAxesCombined,
  FileText,
  ChevronRight,
} from '@lucide/vue'
import {
  book,
  deductions,
  report,
  current,
  go,
  edit,
  reports,
  data,
  includePriorSales as prior,
} from '../state'
import { D, date, exchange, fmt, kr, money, nowYear, sorted, types } from '../lib/model'
import { appliedShield, returnEstimate, esppSummary } from '../lib/engine'
import { afterTax, taxTotals } from '../lib/estimates'
import { timeline, yearsBefore } from '../lib/timeline'
import Plot from './Plot.vue'
import Timeline from './Timeline.vue'
import Help from './Help.vue'
import QuoteDates from './QuoteDates.vue'
import Returns from './Returns.vue'
const activeBanks = computed(() => [...current.value!.banks.values()].filter((n) => n > 0).length)
const completeYears = computed(() => reports.value.filter((y) => y.complete).map((y) => y.y))
const outdated = computed(() => stale(data.value))
const missing = computed(() =>
  Array.from(
    new Set(
      reports.value.flatMap((a) =>
        a.gaps.filter((g) => g.kind !== 'rates' || +g.key < nowYear).map((g) => g.kind + g.key),
      ),
    ),
  ),
)
const chart = ref<'qty' | 'nok' | 'usd'>('nok')
const simple = ref(false)
try {
  simple.value = localStorage.getItem('acn-chart') === 'simple'
} catch {}
function setSimple(value: boolean) {
  simple.value = value
  try {
    localStorage.setItem('acn-chart', value ? 'simple' : 'detailed')
  } catch {}
}
const years = ref(0)
const periods = computed(() => {
  const first = sorted(book.value.trades)[0]?.day
  return [
    { n: 1, label: tr('1 år') },
    { n: 5, label: tr('5 år') },
    { n: 0, label: tr('Alt') },
  ].filter((p) => !p.n || first < yearsBefore(latest.value.date, p.n))
})
const history = computed(() =>
  timeline(book.value, data.value, periods.value.some((p) => p.n === years.value) ? years.value : 0),
)
const unit = computed(() => (fx.value ? D(latest.value.close).mul(fx.value.rate) : null))
const hasSales = computed(() => book.value.trades.some((t) => t.kind === 'sale'))
const latest = computed(() => data.value.latest)
const fx = computed(() => exchange(data.value, latest.value.date))
const val = computed(() => (!current.value?.n ? D(0) : (unit.value?.times(current.value.n) ?? null)))
const points = computed(() =>
  reports.value.flatMap((a) => {
    const latestYear = a.y === nowYear
    const quote = latestYear ? latest.value.close : a.close
    const usd = !a.n ? 0 : quote ? a.n * quote : null
    const v = chart.value === 'qty' ? a.n : chart.value === 'usd' ? usd : latestYear ? val.value : a.value
    return v == null ? [] : [{ label: String(a.y), v: +v }]
  }),
)
const returns = computed(() => returnEstimate(book.value, data.value, reports.value, val.value))
const net = computed(() =>
  returns.value && (unit.value || !current.value?.n)
    ? afterTax(
        reports.value,
        returns.value.profit,
        unit.value ?? D(0),
        taxTotals(deductions.value).nok,
        prior.value,
      )
    : null,
)
const recent = computed(() => sorted(book.value.trades).reverse().slice(0, 5))
const discount = computed(() => returns.value?.discount ?? esppSummary(book.value, data.value))
</script>
<template>
  <section class="stack" v-if="current && report">
    <div class="notice between wrap" v-if="missing.length">
      <span
        >{{ tr('Mangler') }} {{ missing.length }} {{ missing.length === 1 ? tr('verdi') : tr('verdier') }}
        {{ tr('for å beregne tidligere år eller kjøp.') }}</span
      ><button class="link" @click="go('data')">{{ tr('Se hva som mangler') }} <ArrowRight /></button>
    </div>
    <div v-if="Object.values(outdated).some(Boolean)" class="notice stack tight">
      <strong>{{ tr('Kontroller fellesdata') }}</strong>
      <span v-if="outdated.stock || outdated.fx"
        >{{ tr('Markedsverdien bygger på eldre kurser. ACN ·') }} {{ date(latest.date) }}. USD/NOK ·
        {{ date(fx?.date) }}.</span
      >
      <span v-if="outdated.dividends">{{ tr('En nyere utbetaling kan mangle.') }}</span>
      <span v-if="outdated.rate">{{ tr('Fjorårets skjermingsrente mangler.') }}</span>
      <span v-if="completeYears.length"
        >{{ tr('År med fullstendig tallgrunnlag') }} · {{ completeYears.join(', ') }}</span
      >
      <button class="link" @click="go('data')">{{ tr('Se oppdateringer') }}</button>
    </div>
    <div class="stats heroStats">
      <div>
        <span><Layers />{{ tr('Beholdning i dag') }}</span
        ><strong>{{ fmt(current.n, 0) }}{{ current.n === 1 ? tr(' aksje') : tr(' aksjer') }}</strong
        ><small>{{ activeBanks }} {{ activeBanks === 1 ? tr('bank') : tr('banker') }} · ACN</small>
      </div>
      <div class="quote-stat">
        <span
          ><ChartNoAxesCombined />{{ tr('Anslått markedsverdi')
          }}<QuoteDates :stock="latest.date" :fx="fx?.date"
        /></span>
        <strong>{{ kr(val) }}</strong>
        <small class="quote-values">ACN {{ money(latest.close) }} · USD/NOK {{ fmt(fx?.rate, 4) }}</small>
      </div>
      <div>
        <span><Coins />{{ tr('Brutto utbytte i') }} {{ report.y }}</span
        ><strong>{{ kr(report.gross) }}</strong
        ><small
          >{{ report.payouts.length }}
          {{ report.payouts.length === 1 ? tr('utbetaling') : tr('utbetalinger') }}</small
        >
      </div>
    </div>
    <div class="overview">
      <div class="card">
        <div class="between wrap">
          <h2>{{ tr('Beholdning over tid') }}</h2>
          <div class="segment" :aria-label="tr('Vis beholdning som')">
            <button
              v-for="k in ['qty', 'nok', 'usd'] as const"
              :key="k"
              :aria-pressed="chart === k"
              :class="{ active: chart === k }"
              @click="chart = k"
            >
              {{ k === 'qty' ? tr('Aksjer') : k.toUpperCase() }}
            </button>
          </div>
        </div>
        <div class="between wrap chart-choice">
          <small v-if="simple">{{ tr('Ved årsslutt og hittil i år') }}</small>
          <div v-else-if="periods.length > 1" class="segment" role="group" :aria-label="tr('Periode')">
            <button
              v-for="p in periods"
              :key="p.n"
              :aria-pressed="years === p.n"
              :class="{ active: years === p.n }"
              @click="years = p.n"
            >
              {{ p.label }}
            </button>
          </div>
          <small v-else>{{ tr('Siden første kjøp') }}</small>
          <div class="segment" role="group" :aria-label="tr('Graftype')">
            <button :aria-pressed="simple" :class="{ active: simple }" @click="setSimple(true)">
              {{ tr('Enkel') }}</button><button
              :aria-pressed="!simple"
              :class="{ active: !simple }"
              @click="setSimple(false)"
            >
              {{ tr('Detaljert') }}
            </button>
          </div>
        </div>
        <template v-if="!simple">
          <Timeline :points="history.points" :interval="history.interval" :unit="chart" />
          <small v-if="chart !== 'qty'"
            >{{
              tr(
                'Den stiplede linjen er det du betalte for aksjene du eide på hvert tidspunkt. Utbytte og skatt er ikke med.',
              )
            }}
            {{
              book.trades.some((t) => t.kind === 'rsu')
                ? tr('RSU regnes som mottatt uten kontantutlegg.')
                : ''
            }}</small
          >
        </template>
        <Plot
          v-else
          :points="points"
          :suffix="chart === 'qty' ? tr('aksjer') : chart === 'usd' ? 'USD' : tr('kr')"
        />
      </div>
      <div class="card callout">
        <div class="eyebrow"><FileText />{{ tr('Inntektsår') }} {{ report.y }}</div>
        <h2>{{ tr('Skattemelding') }}</h2>
        <dl>
          <div>
            <dt>{{ report.y === nowYear ? tr('Aksjer hittil i år') : tr('Aksjer ved årsslutt') }}</dt>
            <dd>{{ fmt(report.n, 0) }}</dd>
          </div>
          <div>
            <dt>{{ tr('Formuesverdi ved årsslutt') }}</dt>
            <dd>{{ kr(report.value) }}</dd>
          </div>
          <div>
            <dt>{{ tr('Skattepliktig utbytte') }}</dt>
            <dd>{{ kr(report.net) }}</dd>
          </div>
          <template v-if="report.lines.some((line) => line.sale)">
            <div>
              <dt>{{ tr('Skattepliktig gevinst') }}</dt>
              <dd>{{ kr(report.gain) }}</dd>
            </div>
            <div>
              <dt>{{ tr('Fradragsberettiget tap') }}</dt>
              <dd>{{ kr(report.loss) }}</dd>
            </div>
          </template>
          <div>
            <dt>{{ tr('Anvendt skjerming') }} <Help name="carry" /></dt>
            <dd>{{ kr(appliedShield(report)) }}</dd>
          </div>
        </dl>
        <p>
          {{
            report.complete
              ? tr('Se utbytte, gevinst og formue samlet for året.')
              : tr('Noen tall må avklares før du kan bruke oversikten.')
          }}
        </p>
        <button class="primary" @click="go('report')">{{ tr('Se skattemelding') }} <ArrowRight /></button>
      </div>
    </div>
    <div class="grid2">
      <div class="card">
        <div class="between">
          <h2>{{ tr('Siste transaksjoner') }}</h2>
          <button class="link" @click="go('trades')">{{ tr('Vis alle') }} <ArrowRight /></button>
        </div>
        <button v-for="t in recent" :key="t.id" class="txrow" @click="edit(t.kind, t)">
          <span class="tile" :class="{ mint: t.kind !== 'sale' }"
            ><ArrowUpRight v-if="t.kind === 'sale'" /><ArrowDownLeft v-else /></span
          ><span
            >{{ types[t.kind] }}<small>{{ date(t.day) }} · {{ t.bank }}</small></span
          ><strong>{{ t.kind === 'sale' ? '−' : t.kind === 'move' ? '' : '+' }}{{ t.qty }}</strong
          ><ChevronRight />
        </button>
      </div>
      <div class="stack">
        <div class="card">
          <h2>{{ tr('Skjerming i') }} {{ report.y }}</h2>
          <div class="line">
            <span>{{ tr('Fra tidligere år') }}</span><strong>{{ kr(report.opening, 2) }}</strong>
          </div>
          <div class="line">
            <span>{{ tr('Årets nye skjerming') }}</span><strong>{{ kr(report.earned, 2) }}</strong>
          </div>
          <div class="line">
            <span>{{ tr('Til neste år') }}</span><strong>{{ kr(report.closing, 2) }}</strong>
          </div>
          <button class="link gap-top" @click="go('shield')">
            {{ tr('Flere detaljer') }} <ArrowRight />
          </button>
        </div>
        <div class="card" v-if="discount.n">
          <div class="between">
            <h3>{{ tr('Anslått ESPP-rabatt') }}</h3>
            <strong>{{ kr(discount.total) }}</strong>
          </div>
          <small
            >{{ discount.n }} {{ tr('kjøp totalt · 15 % der betalt pris mangler. Før skatt.') }}
            {{ discount.missing ? discount.missing + tr(' kjøp mangler kurser.') : '' }}</small
          >
          <Calculation :metrics="['discount']" />
        </div>
      </div>
    </div>
    <Returns
      v-if="returns"
      :cash="returns"
      :net="net"
      :value="val"
      :date="latest.date"
      :shares="current.n"
      :has-sales="hasSales"
      v-model:prior="prior"
    />
    <p v-else class="notice">
      {{ tr('Avkastning kan først vises når kursene og historikken er komplette.') }}
    </p>
  </section>
</template>
