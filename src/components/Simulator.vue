<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed, ref } from 'vue'
import { book, data, current, ordered, missingTaxInputs } from '../state'
import MissingValue from './MissingValue.vue'
import { amount, quantity, fmt, kr, date, nowYear, today, end, exchange, type Trade } from '../lib/model'
import type { Choice } from '../lib/inventory'
import { lastKnownTaxYear, shareRate } from '../lib/estimates'
import { saleScenario } from '../lib/scenarios'
import { stale } from '../lib/freshness'
import Allocation from './Allocation.vue'
import SaleLots from './SaleLots.vue'
const held = computed(() => current.value?.n ?? 0)
const missingDividend = computed(() => stale(data.value).dividends)
const quote = data.value.latest
const qty = ref(String(Math.min(held.value, 10))),
  usd = ref(String(quote.close)),
  fx = ref(String(exchange(data.value, quote.date)?.rate ?? '')),
  fee = ref('0')
const rate = ref(
  String(
    data.value.rates[nowYear] ??
      data.value.rates[nowYear - 1] ??
      Object.values(data.value.rates).at(-1) ??
      0,
  ),
)
const compare = ref(false),
  announced = ref(true)
const before = ref(end(nowYear)),
  after = ref(nowYear + 1 + '-01-04')
const picks = ref<Choice[]>()
const n = computed(() => quantity(qty.value) ?? 0)
const unit = computed(
  () => ((amount(usd.value) ?? 0) - (amount(fee.value) ?? 0) / n.value) * (amount(fx.value) ?? 0),
)
const dates = computed(() => (compare.value ? [before.value, after.value] : [today]))
const error = computed(() => {
  if (!Number.isInteger(n.value) || n.value <= 0 || n.value > held.value)
    return tr('Velg et helt antall innenfor beholdningen.')
  if (
    !amount(usd.value) ||
    !amount(fx.value) ||
    !Number.isFinite(amount(fee.value) ?? 0) ||
    unit.value <= 0 ||
    !Number.isFinite(unit.value)
  )
    return tr('Kontroller pris, valuta og kurtasje.')
  if (
    compare.value &&
    (before.value < today ||
      before.value > end(nowYear) ||
      !after.value ||
      after.value.slice(0, 4) !== String(nowYear + 1) ||
      !Number.isFinite(amount(rate.value)) ||
      amount(rate.value)! > 100)
  )
    return tr('Kontroller datoer og rente.')
  return ''
})
const results = computed(() => {
  if (error.value) return []
  try {
    return dates.value.map((day) => {
      const t: Trade = {
        kind: 'sale',
        day,
        id: 'scenario',
        bank: '',
        price: amount(usd.value),
        fx: amount(fx.value),
        fee: amount(fee.value),
        qty: n.value,
        picks: picks.value,
      }
      return saleScenario(
        book.value,
        data.value,
        t,
        amount(rate.value) ?? 0,
        compare.value && announced.value,
      )
    })
  } catch {
    return []
  }
})
const selling = computed(() => new Map(results.value[0]?.lines.map((l) => [l.buy.id, l.n])))
</script>
<template>
  <section class="stack">
    <div class="card stack" data-tour="simulate">
      <div class="between wrap">
        <h2>{{ tr('Hva skjer hvis du selger?') }}</h2>
        <span class="tag">{{ tr('Kun simulering') }}</span>
      </div>
      <p>
        {{ tr('Du har') }} {{ held }}
        {{ tr('aksjer. Ingen av valgene endrer porteføljen eller skattemeldingen.') }}
      </p>
      <template v-if="held">
        <p v-if="missingDividend" class="notice">
          {{ tr('En nyere utbetaling kan mangle.') }}
          {{ tr('Kontroller utbyttene før du bruker anslaget for skjerming og skatt.') }}
        </p>
        <div class="segment" role="group" :aria-label="tr('Simuler salg')">
          <button :aria-pressed="!compare" :class="{ active: !compare }" @click="compare = false">
            {{ tr('Salg nå') }}</button><button
            :aria-pressed="compare"
            :class="{ active: compare }"
            @click="compare = true"
          >
            {{ tr('Før og etter årsskiftet') }}
          </button>
        </div>
        <div class="form-grid">
          <label>{{ tr('Antall som selges') }}<input inputmode="numeric" v-model="qty" /></label
          ><label>{{ tr('Pris per aksje · USD') }}<input inputmode="decimal" v-model="usd" /></label
          ><label>USD/NOK<input inputmode="decimal" v-model="fx" /></label
          ><label>{{ tr('Kurtasje totalt · USD') }}<input inputmode="decimal" v-model="fee" /></label>
        </div>
        <small
          >{{ tr('Kursforslag fra') }} {{ date(quote.date) }}{{ tr('. Juster beløpene ved behov.') }}</small
        >
        <Allocation v-model="picks" :qty="n" :unit="unit" :before="ordered" />
        <template v-if="compare">
          <div class="form-grid">
            <label
              >{{ tr('Før årsskiftet')
              }}<input type="date" :min="today" :max="end(nowYear)" v-model="before"
            /></label>
            <label
              >{{ tr('Etter årsskiftet')
              }}<input type="date" :min="nowYear + 1 + '-01-01'" :max="end(nowYear + 1)" v-model="after"
            /></label>
            <label
              >{{ tr('Antatt skjermingsrente') }} {{ nowYear }} (%)<input
                inputmode="decimal"
                v-model="rate"
            /></label>
            <label class="check"
              ><input type="checkbox" v-model="announced" />{{
                tr('Ta med annonserte fremtidige utbytter')
              }}</label
            >
          </div>
          <small>{{
            tr(
              'Samme aksjekurs og valutakurs i begge tilfeller. Rentesatsen er en antakelse. Datoene er tenkte og kan være børsfridager. Ingen nye kjøp er forutsatt.',
            )
          }}</small>
        </template>
      </template>
    </div>
    <template v-if="held">
      <p v-if="error" class="notice">{{ error }}</p>
      <MissingValue
        v-else-if="results.includes(null) && missingTaxInputs.length === 1"
        :gap="missingTaxInputs[0]"
      />
      <p v-else-if="!results.length || results.includes(null)" class="notice">
        {{ tr('Kontroller valgte kjøp, historikk og manglende kurser før simulering.') }}
      </p>
      <template v-else>
        <div :class="{ grid2: compare }">
          <template v-for="r in results" :key="r?.day">
            <div class="card scenario" v-if="r">
              <span class="eyebrow">{{ date(r.day) }}</span>
              <h2>{{ kr(r.proceeds, 2) }}</h2>
              <small>{{ tr('Oppgjør etter kurtasje, før skatt') }}</small>
              <div class="line">
                <span>{{ tr('Skjerming brukt på gevinst') }}</span><strong>{{ kr(r.used, 2) }}</strong>
              </div>
              <div class="line">
                <span>{{ tr('Skattepliktig gevinst') }}</span><strong>{{ kr(r.gain, 2) }}</strong>
              </div>
              <div class="line">
                <span>{{ tr('Fradragsberettiget tap') }}</span><strong>{{ kr(r.loss, 2) }}</strong>
              </div>
              <div class="line">
                <span
                  >{{ r.tax.lt(0) ? tr('Anslått lavere skatt') : tr('Anslått skatt') }} ·
                  {{ fmt(shareRate(r.day) * 100) }} %</span
                ><strong>{{ kr(r.tax.abs(), 2) }}</strong>
              </div>
              <div class="line subtotal">
                <span>{{ tr('Etter skatt på salget') }}</span><strong>{{ kr(r.after, 2) }}</strong>
              </div>
              <div class="line">
                <span>{{ tr('Skjerming som bortfaller') }}</span><strong>{{ kr(r.expired, 2) }}</strong>
              </div>
              <div class="line">
                <span>{{ tr('Aksjer igjen') }}</span><strong>{{ r.n }}</strong>
              </div>
              <div class="line">
                <span>{{ tr('Resterende tidligere skjerming') }}</span><strong>{{
                  kr(r.remaining, 2)
                }}</strong>
              </div>
              <details>
                <summary>{{ tr('Hvilke kjøp selges?') }}</summary>
                <div v-for="l in r.lines" :key="l.buy.id" class="line">
                  <span
                    >{{ date(l.buy.day) }} · {{ l.n }} {{ tr('aksjer')
                    }}<small>{{ l.buy.bank }} · {{ kr(l.offset, 2) }} {{ tr('skjermet') }}</small></span
                  ><strong>{{ kr(l.gain!.minus(l.loss!), 2) }}</strong>
                </div>
              </details>
              <small v-if="r.future.length"
                >{{ tr('Forutsatte betalinger i grunnlaget ·') }}
                {{ r.future.map((d) => date(d.pay)).join(', ') }}</small
              >
            </div></template
          >
        </div>
        <div class="calcbox stack tight" v-if="compare && results[1] && results[0]">
          {{ tr('Forskjell i oppgjør etter anslått skatt på salget (etter minus før årsskiftet)') }}
          <b>{{ kr(results[1].after.minus(results[0].after), 2) }}</b>
          <small
            >{{ tr('Endring i skjerming brukt på gevinst') }} ·
            {{ kr(results[1].used.minus(results[0].used), 2) }}. {{ tr('Endring i anslått skatt') }} ·
            {{ kr(results[1].tax.minus(results[0].tax), 2) }}.</small
          >
          <small v-if="results[1].tax.eq(results[0].tax)">{{
            tr(
              'Lik skatt i begge tilfeller. Ny skjerming kan være brukt opp mot utbytte eller falle bort ved tap.',
            )
          }}</small>
        </div>
        <p class="note">
          {{
            tr(
              'Tallene gjelder selve salget. Skatt på utbytte er utenfor sammenligningen. Et tapsfradrag forutsettes utnyttet fullt ut og kommer separat fra bankoppgjøret. Resterende skjerming er tidligere saldo etter kjente utbytter, før eventuell ny skjerming i salgsåret.',
            )
          }}
        </p>
        <small
          >{{
            tr(
              'Utbytter med passert ex-dato er med. Fremtidige utbetalinger uten kjent valutakurs bruker valgt USD/NOK. Ukjente utbytter er utelatt. Siste kjente skattesats videreføres etter',
            )
          }}
          {{ lastKnownTaxYear }}.</small
        >
      </template>
      <SaleLots
        v-if="!compare && amount(usd) && amount(fx)"
        :price="amount(usd)!"
        :fx="amount(fx)!"
        :selling="selling"
      />
    </template>
  </section>
</template>
