<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed, ref } from 'vue'
import type Decimal from 'decimal.js'
import { book, data, viewLot } from '../state'
import { date, fmt, kr, money, types } from '../lib/model'
import { saleByLot } from '../lib/scenarios'
const props = defineProps<{ price: number; fx: number; selling: Map<string, number> }>()
const rows = computed(() => saleByLot(book.value, data.value, props.price, props.fx))
const perShare = ref(false)
const show = (v: Decimal | null, n: number) => (perShare.value ? kr(v?.div(n), 2) : kr(v))
const signed = (v: Decimal | null, n: number) => (v?.gt(0) ? '+ ' : '') + show(v, n)
const count = (status: string) =>
  rows.value?.filter((r) => r.status === status).reduce((sum, r) => sum + r.n, 0) ?? 0
const outcomes = computed(() => [
  { n: count('loss'), text: tr('gir skattefradrag'), tone: 'green' },
  { n: count('free'), text: tr('kan selges uten skatt'), tone: '' },
  { n: count('gain'), text: tr('gir skatt'), tone: 'warn' },
])
</script>
<template>
  <div v-if="rows" class="card stack sale-lots">
    <div class="between wrap">
      <h2>{{ tr('Gevinst og tap per kjøp') }}</h2>
      <div class="segment" role="group" :aria-label="tr('Vis beløp')">
        <button :class="{ active: !perShare }" :aria-pressed="!perShare" @click="perShare = false">
          {{ tr('Hele raden') }}</button><button
          :class="{ active: perShare }"
          :aria-pressed="perShare"
          @click="perShare = true"
        >
          {{ tr('Per aksje') }}
        </button>
      </div>
    </div>
    <p class="note">
      {{
        tr('Slik slår prisen ovenfor ut for hvert kjøp du fortsatt eier. De eldste aksjene selges først.')
      }}
      <template v-if="rows.some((r) => r.buy.kind === 'espp')">{{
        tr(
          'For ESPP regnes skatten fra markedsverdien da du kjøpte, ikke fra det du betalte. Derfor kan du ha tjent penger og likevel få skattefradrag for tap.',
        )
      }}</template>
    </p>
    <div class="flex wrap">
      <template v-for="o in outcomes" :key="o.text"
        ><span v-if="o.n" class="tag" :class="o.tone"
          >{{ fmt(o.n, 0) }} {{ o.n === 1 ? tr('aksje') : tr('aksjer') }} {{ o.text }}</span
        ></template
      >
    </div>
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th>{{ tr('Kjøpt') }}</th>
            <th>{{ tr('Skatt ved salg') }}</th>
            <th>{{ tr('Mot det du betalte') }}</th>
            <th>{{ tr('Skattemessig resultat') }}</th>
            <th>{{ tr('Ubrukt skjerming') }}</th>
            <th>{{ tr('Kursgrenser') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.buy.id" :class="{ selling: selling.has(r.buy.id) }">
            <td>
              <button class="link" @click="viewLot(r.buy.id)">{{ date(r.buy.day) }}</button>
              <small
                >{{ types[r.buy.kind] }} · {{ r.n }} {{ r.n === 1 ? tr('aksje') : tr('aksjer') }}</small
              >
              <small v-if="selling.has(r.buy.id)" class="sold-now"
                >{{ tr('Selges') }} · {{ selling.get(r.buy.id) }} {{ tr('av') }} {{ r.n }}</small
              >
            </td>
            <td>
              <span v-if="r.status === 'free'" class="tag">{{ tr('Ingen skatt') }}</span><span
                v-else
                class="tag"
                :class="r.status === 'loss' ? 'green' : 'warn'"
                >{{ r.status === 'loss' ? tr('Lavere skatt') : tr('Skatt') }}
                {{ show(r.tax.abs(), r.n) }}</span
              >
            </td>
            <td>
              <template v-if="r.paid"
                ><b :class="r.value.lt(r.paid) ? 'negative' : 'positive'">{{
                  signed(r.value.minus(r.paid), r.n)
                }}</b
                ><small>{{ tr('Betalt') }} {{ show(r.paid, r.n) }}</small></template
              ><template v-else>–</template>
            </td>
            <td>
              {{ signed(r.value.minus(r.basis), r.n)
              }}<small>{{ tr('Inngangsverdi') }} {{ show(r.basis, r.n) }}</small>
            </td>
            <td>{{ show(r.shield, r.n) }}</td>
            <td>
              {{ tr('Tap under') }} {{ money(r.lossBelow)
              }}<small>{{ tr('Skatt over') }} {{ money(r.taxAbove) }}</small>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <small>{{
      tr(
        'Regnet uten kurtasje og med valutakursen du har valgt. Mellom kursgrensene dekker ubrukt skjerming hele gevinsten. «Mot det du betalte» er uten utbytte og skatt.',
      )
    }}</small>
  </div>
</template>
