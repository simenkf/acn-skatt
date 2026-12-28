<script setup lang="ts">
import Calculation from './Calculation.vue'
import { tr } from '../lib/i18n'
import { computed, ref } from 'vue'
import { data, reports } from '../state'
import { today, fmt, kr, date } from '../lib/model'
import { dividendsByYear } from '../lib/estimates'
import { total } from '../lib/engine'
import NextDividend from './NextDividend.vue'
import Plot from './Plot.vue'
const perPayment = ref(false)
const paid = computed(() =>
  data.value.div.filter((d) => d.pay <= today).sort((a, b) => a.pay.localeCompare(b.pay)),
)
const company = computed(() =>
  perPayment.value
    ? paid.value.map((d) => ({
        label: date(d.pay),
        short: d.pay.slice(5, 7) + '/' + d.pay.slice(2, 4),
        v: d.usd,
      }))
    : dividendsByYear(paid.value),
)
const held = computed(() => reports.value.filter((a) => a.lines.length))
const amounts = computed(() =>
  held.value.flatMap((a) => (a.gross ? [{ label: String(a.y), v: +a.gross }] : [])),
)
const gross = computed(() => total(held.value.map((a) => a.gross)))
const events = computed(() => held.value.flatMap((a) => a.payouts))
const usd = computed(() => total(events.value.map((d) => d.dollars)))
</script>
<template>
  <div class="card sumdiv">
    <div>
      <span class="eyebrow">{{ tr('Ditt samlede utbytte') }}</span><strong>{{ kr(gross, 2) }}</strong
      ><small
        >{{ fmt(usd) }} USD · {{ events.length }}
        {{ events.length === 1 ? tr('utbetaling') : tr('utbetalinger') }} {{ tr('i hele perioden') }}</small
      >
      <Calculation :metrics="['gross', 'usd']" />
    </div>
    <p>
      {{
        tr(
          'Brutto utbytte før skjerming og kildeskatt. Hver utbetaling er regnet om med sin egen valutakurs.',
        )
      }}
    </p>
  </div>
  <NextDividend />
  <div class="grid2 divplots">
    <div class="card">
      <h2>{{ tr('Utbytte per aksje') }}</h2>
      <small>{{ tr('Accenture · USD fra') }} {{ paid[0]?.pay.slice(0, 4) }} {{ tr('til i dag') }}</small>
      <div class="segment" role="group" :aria-label="tr('Utbytte per aksje')">
        <button :aria-pressed="!perPayment" :class="{ active: !perPayment }" @click="perPayment = false">
          {{ tr('Per år') }}</button><button
          :aria-pressed="perPayment"
          :class="{ active: perPayment }"
          @click="perPayment = true"
        >
          {{ tr('Per utbetaling') }}
        </button>
      </div>
      <Plot :points="company" suffix="USD" />
      <small>{{
        perPayment
          ? tr('Hvert punkt er én utbetaling. Antall utbetalinger i året har endret seg.')
          : tr(
              'I 2019 kom én halvårsutbetaling og én kvartalsutbetaling. Årets sum viser det som er utbetalt hittil.',
            )
      }}</small>
    </div>
    <div class="card">
      <h2>{{ tr('Ditt utbytte per år') }}</h2>
      <small>{{ tr('Brutto utbytte i NOK for årene du eide aksjer') }}</small>
      <div class="legend"><span class="dot" /> {{ tr('Dine utbetalinger') }}</div>
      <Plot v-if="amounts.some((a) => a.v > 0)" :points="amounts" bars teal :suffix="tr('kr')" />
      <p v-else class="calcbox">
        {{
          events.length
            ? tr('Vi mangler valutakurs for å vise beløpene i kroner.')
            : tr('Du har ennå ingen utbetalinger å vise.')
        }}
      </p>
      <small>{{
        tr('Inneværende år viser det som er utbetalt hittil. År uten beholdning er utelatt.')
      }}</small>
    </div>
  </div>
  <p v-if="!gross || held.some((y) => y.possibleGap)" class="notice">
    {{ tr('Noen kurser eller utbetalinger kan mangle. Kontroller grunnlaget i «Kurser og satser».') }}
  </p>
</template>
