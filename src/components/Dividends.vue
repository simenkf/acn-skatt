<script setup lang="ts">
import Calculation from './Calculation.vue'
import { tr } from '../lib/i18n'
import { computed, ref } from 'vue'
import { data, reports } from '../state'
import { today, fmt, kr, date } from '../lib/model'
import { dividendsByYear } from '../lib/estimates'
import { total, uniqueGaps } from '../lib/engine'
import MissingValue from './MissingValue.vue'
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
const held = computed(() => reports.value.filter((a) => a.lines.length || a.received.length))
const amounts = computed(() =>
  held.value.flatMap((a) => {
    if (!a.gross) return []
    return [
      {
        label: String(a.y),
        v: +a.gross,
        parts: a.net && a.used ? ([+a.net, +a.used] as const) : undefined,
      },
    ]
  }),
)
const missingSplit = computed(() => amounts.value.some((a) => !a.parts))
const missingGross = computed(() => held.value.filter((a) => !a.gross))
const missingFx = computed(() => [
  ...new Set(missingGross.value.flatMap((a) => a.payouts.filter((p) => !p.fx).map((p) => p.pay))),
])
const splitGaps = computed(() =>
  uniqueGaps(held.value.filter((a) => a.gross && !a.net)).filter((g) => g.kind !== 'end'),
)
const gross = computed(() => total(held.value.map((a) => a.receivedGross)))
const events = computed(() => held.value.flatMap((a) => a.received))
const usd = computed(() => total(events.value.map((d) => d.dollars)))
</script>
<template>
  <div class="card sumdiv">
    <div>
      <span class="eyebrow">{{ tr('Ditt samlede utbytte') }}</span><strong>{{ kr(gross) }}</strong
      ><small
        >{{ fmt(usd, 0) }} USD · {{ events.length }}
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
      <small>{{ tr('Utbytte i NOK etter inntektsår') }}</small>
      <Plot
        v-if="amounts.some((a) => a.v > 0)"
        :points="amounts"
        bars
        :suffix="tr('kr')"
        :series="[tr('Skattepliktig utbytte'), tr('Skjermet utbytte')]"
        :total-label="tr('Brutto utbytte')"
        :unsplit-label="tr('Brutto utbytte · fordeling mangler')"
      />
      <p v-else-if="!missingSplit && !missingGross.length" class="calcbox">
        {{
          events.length
            ? tr('Vi mangler valutakurs for å vise beløpene i kroner.')
            : tr('Du har ennå ingen utbetalinger å vise.')
        }}
      </p>
      <MissingValue v-if="splitGaps.length === 1" :gap="splitGaps[0]" />
      <small v-else-if="missingSplit">{{
        tr('År uten beregnet skjerming viser brutto utbytte uten fordeling.')
      }}</small>
      <small v-if="missingGross.length">
        {{ tr('År uten kjent brutto utbytte i NOK er utelatt:') }}
        {{ missingGross.map((a) => a.y).join(', ') }}.
      </small>
      <MissingValue v-if="missingFx.length === 1" :gap="{ kind: 'fx', key: missingFx[0] }" />
      <small>{{
        tr('Inntektsåret kan avvike fra utbetalingsåret når utbyttet betales etter nyttår.')
      }}</small>
    </div>
  </div>
  <p v-if="!gross || held.some((y) => y.possibleGap)" class="notice">
    {{ tr('Noen kurser eller utbetalinger kan mangle. Kontroller grunnlaget i «Kurser og satser».') }}
  </p>
</template>
