<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed } from 'vue'
import { book, data, reports } from '../state'
import { attribution, yearChange } from '../lib/performance'
import { kr } from '../lib/model'
import type { returnEstimate } from '../lib/engine'
import type Decimal from 'decimal.js'
const props = defineProps<{ cash: NonNullable<ReturnType<typeof returnEstimate>>; value: Decimal | null }>()
const breakdown = computed(() => {
  const a = attribution(book.value, data.value)
  if (!a || !props.cash.discount.total) return
  return [
    { label: tr('Aksjekurs'), v: a.price },
    { label: tr('Valuta'), v: a.fx },
    { label: tr('ESPP-rabatt'), v: props.cash.discount.total },
    { label: tr('Brutto utbytte'), v: props.cash.dividends },
    { label: tr('Mottatte RSU-aksjer'), v: a.awards },
    { label: tr('Gebyrer'), v: a.fees },
  ].filter((r) => !r.v.isZero())
})
// Display the occasional øre difference without changing any calculated component.
const rounding = computed(() =>
  breakdown.value?.reduce(
    (left, row) => left.minus(row.v.toDecimalPlaces(2)),
    props.cash.profit.toDecimalPlaces(2),
  ),
)
const peak = computed(() => Math.max(1, ...(breakdown.value ?? []).map((r) => r.v.abs().toNumber())))
const year = computed(() => yearChange(book.value, data.value, reports.value, props.value))
</script>
<template>
  <details v-if="breakdown?.length" class="pieces">
    <summary>{{ tr('Hvor kommer avkastningen fra?') }}</summary>
    <div v-for="row in breakdown" :key="row.label" class="bar-row">
      <span>{{ row.label }}</span>
      <div class="axis">
        <i
          :class="{ minus: row.v.lt(0) }"
          :style="{ width: (row.v.abs().toNumber() / peak) * 50 + '%' }"
        ></i>
      </div>
      <strong>{{ kr(row.v, 2) }}</strong>
    </div>
    <small v-if="rounding && !rounding.isZero()" class="line"
      ><span>{{ tr('Avrunding') }}</span
      ><span>{{ kr(rounding, 2) }}</span></small
    >
    <div class="line subtotal">
      <span>{{ tr('Samlet før skatt') }}</span><strong>{{ kr(cash.profit, 2) }}</strong>
    </div>
    <small>{{
      tr(
        'Vi måler kursendringen med kjøpsdagens valutakurs. Resten av endringen i kroner skyldes valuta. RSU måles fra oppgitt inngangsverdi. Gebyrer og rabatt vises separat.',
      )
    }}</small>
  </details>
  <details v-if="year" class="pieces">
    <summary>{{ tr('Hva har skjedd siden i fjor?') }}</summary>
    <div class="line">
      <span>{{ tr('Aksjer ved inngangen til') }} {{ year.y }}</span
      ><strong>{{ year.initial }}</strong>
    </div>
    <div class="line">
      <span>{{ tr('Kjøpt eller mottatt') }}</span><strong>+ {{ year.shares }}</strong>
    </div>
    <div class="line">
      <span>{{ tr('Solgt') }}</span><strong>− {{ year.sales }}</strong>
    </div>
    <div class="line subtotal">
      <span>{{ tr('Beholdning i dag') }}</span><strong>{{ year.now }}</strong>
    </div>
    <div class="line">
      <span>{{ tr('Markedsverdi ved årets start') }}</span><strong>{{ kr(year.start, 2) }}</strong>
    </div>
    <div class="line">
      <span>{{ tr('Betalt for aksjer') }}</span><strong>{{ kr(year.cost, 2) }}</strong>
    </div>
    <div class="line">
      <span>{{ tr('Mottatt ved salg') }}</span><strong>{{ kr(year.received, 2) }}</strong>
    </div>
    <div class="line">
      <span>{{ tr('Markedsverdi nå') }}</span><strong>{{ kr(value, 2) }}</strong>
    </div>
    <div class="line">
      <span>{{ tr('Brutto utbytte') }}</span><strong>{{ kr(year.gross, 2) }}</strong>
    </div>
    <div class="line subtotal">
      <span>{{ tr('Resultat hittil i år før skatt') }}</span><strong>{{ kr(year.profit, 2) }}</strong>
    </div>
    <small>{{
      tr(
        'Resultatet er verdiendringen pluss salg og utbytte, fratrukket kjøp. Rabatt og eventuelle tildelinger er inkludert.',
      )
    }}</small>
  </details>
</template>
