<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed, watch } from 'vue'
import { data } from '../state'
import { date, kr, types, type Trade } from '../lib/model'
import { basis } from '../lib/engine'
import { planSale, remaining, type Choice } from '../lib/inventory'
const props = defineProps<{ before: Trade[]; qty: number; unit?: number }>()
const picks = defineModel<Choice[]>()
const open = computed(() => remaining(props.before))
const plan = computed(() => {
  if (!Number.isInteger(props.qty) || props.qty <= 0 || props.qty > open.value.reduce((n, l) => n + l.n, 0))
    return
  const p = planSale(open.value, props.qty)
  return p.tied.length ? p : undefined
})
const defaults = computed(
  () =>
    plan.value?.parts
      .filter((x) => plan.value?.tied.includes(x.lot))
      .map((x) => ({ id: x.lot.t.id, qty: x.n })) ?? [],
)
function count(id: string) {
  return (picks.value ?? defaults.value).find((e) => e.id === id)?.qty ?? 0
}
function update(id: string, e: Event) {
  const value = Number((e.target as HTMLInputElement).value)
  picks.value = plan
    .value!.tied.map((l) => ({ id: l.t.id, qty: l.t.id === id ? value : count(l.t.id) }))
    .filter((l) => l.qty !== 0)
}
const sum = computed(() => plan.value?.tied.reduce((a, l) => a + count(l.t.id), 0))
const profit = computed(() => {
  if (!props.unit || !plan.value || sum.value !== plan.value.needed) return null
  let result = 0
  for (const l of plan.value.tied) {
    const cost = basis(l.t, data.value)
    if (!cost) return null
    result += (props.unit - cost.toNumber()) * count(l.t.id)
  }
  return result
})
watch(
  () => [props.qty, props.before],
  () => (picks.value = undefined),
)
</script>
<template>
  <div v-if="plan" class="calcbox stack tight">
    <h3>{{ tr('Kjøp samme dag ·') }} {{ date(plan.tied[0].t.day) }}</h3>
    <p>
      {{ tr('Fordel') }} {{ plan.needed }} {{ tr('aksjer fra denne datoen. Eldre kjøp brukes først.') }}
    </p>
    <label class="split-pick" v-for="(l, i) in plan.tied" :key="l.t.id">
      <span
        >{{ i + 1 }} · {{ types[l.t.kind] }} · {{ l.t.bank
        }}<small
          >{{ kr(basis(l.t, data), 2) }} {{ tr('per aksje ·') }} {{ l.n }} {{ tr('tilgjengelig') }}</small
        ></span
      >
      <input
        type="number"
        min="0"
        :max="l.n"
        step="1"
        :value="count(l.t.id)"
        @input="update(l.t.id, $event)"
      />
    </label>
    <span v-if="sum !== plan.needed" class="bad"
      >{{ tr('Fordelt') }} {{ sum }} {{ tr('av') }} {{ plan.needed }}{{ tr('. Kontroller antall.') }}</span
    >
    <div v-else-if="profit !== null" class="line">
      <span>{{ tr('Resultat for disse kjøpene før skjerming') }}</span
      ><strong>{{ kr(profit, 2) }}</strong>
    </div>
    <button type="button" class="link" @click="picks = undefined">
      {{ tr('Bruk registreringsrekkefølge') }}
    </button>
  </div>
</template>
