<script setup lang="ts">
import { computed, ref } from 'vue'
import { tr } from '../lib/i18n'
import type { Deduction } from '../lib/estimates'
import { bankList, book, commit } from '../state'
const props = defineProps<{ deduction: Deduction }>()
const pay = computed(() => props.deduction.p.pay)
const custom = computed(() => book.value.dividendBanks?.[pay.value])
const editor = ref<HTMLDetailsElement>()
const allocations = ref<{ bank: string; qty: number }[]>([])
function start() {
  if (!editor.value?.open) return
  const banks = new Set([...bankList.value, ...props.deduction.rows.map((r) => r.bank)])
  allocations.value = [...banks].map((bank) => ({
    bank,
    qty: props.deduction.rows.find((r) => r.bank === bank)?.n ?? 0,
  }))
}
const valid = computed(
  () =>
    allocations.value.every((r) => Number.isInteger(r.qty) && r.qty >= 0) &&
    allocations.value.reduce((s, r) => s + r.qty, 0) === props.deduction.p.n,
)
function apply(reset = false) {
  const dividendBanks = { ...book.value.dividendBanks }
  if (reset) delete dividendBanks[pay.value]
  else {
    if (!valid.value) return
    dividendBanks[pay.value] = allocations.value.filter((r) => r.qty > 0)
  }
  const next = { ...book.value }
  if (Object.keys(dividendBanks).length) next.dividendBanks = dividendBanks
  else delete next.dividendBanks
  commit(next)
  if (editor.value) editor.value.open = false
}
</script>
<template>
  <details class="payment-banks" ref="editor" @toggle="start">
    <summary>{{ custom ? tr('Valgt bankfordeling') : tr('Hvilken bank betalte utbyttet?') }}</summary>
    <form class="stack tight" @submit.prevent="apply()">
      <small>{{
        tr(
          'Sjekk utbyttet i hver bank. Før antallet aksjer hver bank betalte for. Dette gjelder bare denne utbetalingen.',
        )
      }}</small>
      <small>{{ tr('Antall aksjer totalt') }} · {{ deduction.p.n }}</small>
      <label class="split-pick" v-for="r in allocations" :key="r.bank"
        >{{ r.bank
        }}<input type="number" min="0" :max="deduction.p.n" step="1" required v-model.number="r.qty"
      /></label>
      <button type="submit" class="small" :disabled="!valid">{{ tr('Bruk fordeling') }}</button>
      <button class="link" type="button" v-if="custom" @click="apply(true)">
        {{ tr('Tilbakestill til før ex-dato') }}
      </button>
    </form>
  </details>
</template>
