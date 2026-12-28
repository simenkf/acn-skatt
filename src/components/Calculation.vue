<script setup lang="ts">
import { computed, ref } from 'vue'
import { Calculator, ChevronDown } from '@lucide/vue'
import { tr } from '../lib/i18n'
import { type Report } from '../lib/engine'
import { names, explanations, displayed, trace, type Metric } from '../lib/trace'
import { book, reports, deductions, data, effectiveChanges, temporaryV2A } from '../state'
import { deduction } from '../lib/estimates'
import Dialog from './Dialog.vue'

const props = defineProps<{ metrics: Metric[]; year?: Report }>()
const visible = ref(false)
const metric = ref<Metric>(props.metrics[0])
const opened = ref<number>()
const limit = ref(30)
function reset() {
  opened.value = undefined
  limit.value = 30
}
function open() {
  reset()
  metric.value = props.metrics[0]
  visible.value = true
}
const result = computed(() => {
  const report = props.year ?? reports.value.at(-1)
  if (!visible.value || !report) return
  const years = props.year ? [props.year] : reports.value
  const payments =
    props.year && (metric.value === 'gross' || metric.value === 'usd')
      ? report.payouts.map((p) => deduction(p, book.value, temporaryV2A.value))
      : props.year
        ? deductions.value.filter((d) => d.p.pay.startsWith(String(report.y)))
        : deductions.value
  return trace(metric.value, {
    report,
    previous: reports.value.find((y) => y.y === report.y - 1),
    years,
    payments,
    data: data.value,
    book: book.value,
    changes: effectiveChanges.value,
  })
})
const parts = computed(() =>
  opened.value == null ? [] : (result.value?.rows[opened.value]?.details() ?? []),
)
</script>
<template>
  <button
    type="button"
    class="link trace-trigger"
    :title="names[metrics[0]]"
    aria-haspopup="dialog"
    @click="open"
  >
    <Calculator />{{ tr('Vis beregning') }}
  </button>
  <Teleport to="body">
    <Dialog
      v-if="visible && result"
      wide
      class="trace"
      :title="tr('Slik er tallet beregnet')"
      @dismiss="visible = false"
    >
      <div class="stack">
        <div class="between wrap">
          <select v-if="metrics.length > 1" v-model="metric" :aria-label="tr('Velg tall')" @change="reset">
            <option v-for="k in metrics" :key="k" :value="k">{{ names[k] }}</option>
          </select>
          <h3 v-else>{{ names[metric] }}</h3>
          <span class="tag">{{ year?.y ?? tr('Alle år') }}</span>
        </div>
        <div class="trace-total" aria-live="polite">
          <strong>{{ displayed(result.amount, metric) }}</strong>
          <p>{{ explanations[metric] }}</p>
          <small v-if="result.amount === null">{{
            tr('Det mangler grunnlag for summen. En strek betyr at verdien er ukjent.')
          }}</small>
        </div>
        <div class="trace-rows" v-if="result.rows.length" :key="metric">
          <div v-for="(row, i) in result.rows.slice(0, limit)" :key="i" class="trace-row">
            <button
              type="button"
              :aria-expanded="opened === i"
              @click="opened = opened === i ? undefined : i"
            >
              <span
                >{{ row.title }}<small>{{ row.subtitle }}</small></span
              >
              <b>{{ displayed(row.amount, metric) }}</b>
              <ChevronDown />
            </button>
            <div class="trace-parts" v-if="opened === i">
              <div v-for="(p, j) in parts" :key="j">
                <span
                  >{{ p.label }}<small v-if="p.source">{{ p.source }}</small></span
                ><b>{{ p.value }}</b>
              </div>
            </div>
          </div>
          <button class="link gap-top" v-if="result.rows.length > limit" @click="limit += 30">
            {{ tr('Vis flere') }} · {{ limit }} {{ tr('av') }} {{ result.rows.length }}
          </button>
        </div>
        <small v-else>{{ tr('Ingen poster for denne perioden.') }}</small>
        <small>{{
          tr('Beløpene vises avrundet. Summen bruker tallene fra beregningen før visningsavrunding.')
        }}</small>
      </div>
    </Dialog>
  </Teleport>
</template>
