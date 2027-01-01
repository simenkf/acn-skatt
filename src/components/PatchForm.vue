<script setup lang="ts">
import { tr } from '../lib/i18n'
import { ref, watch } from 'vue'
import { amount, end, labels, nowYear, today, year, type Patch } from '../lib/model'
import { changes, patchTarget, close, error, data, toast } from '../state'
import Dialog from './Dialog.vue'
const kind = ref(patchTarget.value?.kind ?? 'rates')
const id = ref(''),
  value = ref(''),
  pay = ref(''),
  declared = ref(''),
  existing = ref('')
function prefill(k = '') {
  existing.value = k
  id.value = k || (['rates', 'end'].includes(kind.value) ? String(nowYear) : today)
  const d = data.value.div.find((d) => d.ex === k)
  const old = k
    ? changes.value.find((m) => m.kind === kind.value && (m.key === k || m.div?.ex === k))
    : undefined
  if (old) existing.value = old.key
  const x = data.value
  const suggested =
    kind.value === 'rates'
      ? x.rates[k]
      : kind.value === 'fx'
        ? x.fx[k]
        : kind.value === 'end'
          ? x.end[k]?.close
          : kind.value === 'div'
            ? d?.usd
            : undefined
  value.value = String(old?.value ?? suggested ?? '')
  declared.value = d?.declared ?? ''
  pay.value = d?.pay ?? ''
}
prefill(patchTarget.value?.key)
watch(kind, () => prefill())
function save() {
  const n = amount(value.value)
  const key = String(id.value)
  if (n === undefined || !Number.isFinite(n) || n > 1e6 || (kind.value === 'rates' ? n > 100 : n <= 0)) {
    error.value = tr('Kontroller beløp eller sats.')
    return
  }
  const c: Patch = { kind: kind.value, key, value: n }
  if (kind.value === 'div') {
    if (!declared.value || !pay.value || declared.value > key || pay.value < key) {
      error.value = tr('Vedtaksdato må være senest på ex-dato, og utbetalingsdato tidligst på ex-dato.')
      return
    }
    if (
      data.value.div.some(
        (d) =>
          d.ex !==
            (changes.value.find((m) => m.kind === 'div' && m.key === existing.value)?.div?.ex ??
              existing.value) &&
          (d.pay === pay.value || d.ex === key),
      )
    ) {
      error.value = tr('En slik utdeling finnes allerede. Rediger raden i tabellen.')
      return
    }
    c.key = existing.value || key
    c.div = { declared: declared.value, pay: pay.value, ex: key, usd: n }
  }
  changes.value = [...changes.value.filter((p) => p.key !== c.key || p.kind !== c.kind), c]
  close()
  toast(tr('Beregningene er oppdatert for denne økten.'))
}
</script>
<template>
  <Dialog :title="tr('Midlertidig verdi')" @dismiss="close">
    <form class="stack" @submit.prevent="save">
      <div class="notice">
        {{
          tr(
            'Verdien påvirker bare beregningene i denne økten. Den blir borte når du laster siden på nytt.',
          )
        }}
      </div>
      <label
        >{{ tr('Datatype')
        }}<select v-model="kind">
          <option v-for="(label, k) in labels" :value="k" :key="k">{{ label }}</option>
        </select></label
      >
      <label v-if="kind === 'rates' || kind === 'end'"
        >{{ tr('Inntektsår') }}<input type="number" min="2006" :max="nowYear" v-model="id" required
      /></label>
      <template v-else>
        <label v-if="kind === 'div'"
          >{{ tr('Vedtaksdato') }}<input v-model="declared" type="date" required :max="today"
        /></label>
        <label
          >{{ kind === 'div' ? 'Ex-dato' : tr('Dato')
          }}<input
            type="date"
            v-model="id"
            min="2002-01-01"
            :max="
              kind === 'div'
                ? end(nowYear + 1)
                : kind === 'fx'
                  ? end(Math.max(nowYear, year(existing || today)))
                  : today
            "
            required
        /></label>
        <label v-if="kind === 'div'"
          >{{ tr('Utbetalingsdato') }}<input type="date" v-model="pay" required :max="end(nowYear + 1)"
        /></label>
      </template>
      <label
        >{{ kind === 'rates' ? tr('Rente i prosent') : kind === 'fx' ? 'NOK per USD' : tr('USD per aksje')
        }}<input v-model="value" inputmode="decimal" required placeholder="0,00"
      /></label>
      <p v-if="error" role="alert" class="bad">{{ error }}</p>
      <div class="actions">
        <button type="button" @click="close">{{ tr('Avbryt') }}</button><button class="primary">
          {{ tr('Bruk i denne økten') }}
        </button>
      </div>
    </form></Dialog
  >
</template>
