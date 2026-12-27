<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed, ref, watch } from 'vue'
import { Plus, Table2, FileSpreadsheet, ListPlus, Pencil, Search, ArrowLeftRight, Minus } from '@lucide/vue'
import { book, data, edit, modal, reports, isDemo, touring, viewLot } from '../state'
import { basis } from '../lib/engine'
import {
  date,
  exchange,
  fmt,
  kr,
  market,
  money,
  sorted,
  types,
  year,
  type Trade,
  isBuy,
} from '../lib/model'
import Rounds from './Rounds.vue'
import Help from './Help.vue'
const hasTransfers = computed(() => book.value.trades.some((tx) => tx.kind === 'move'))
const term = ref(''),
  filter = ref(0),
  limit = ref(50)
watch([term, filter], () => (limit.value = 50))
const list = computed(() =>
  sorted(book.value.trades)
    .reverse()
    .filter(
      (t) =>
        (!filter.value || year(t.day) === filter.value) &&
        [t.bank, t.to, t.note, types[t.kind], date(t.day)]
          .join(' ')
          .toLowerCase()
          .includes(term.value.toLowerCase()),
    ),
)
function amount(t: Trade) {
  if (t.kind === 'move') return '–'
  const rate = t.fx ?? exchange(data.value, t.day)?.rate
  if (t.kind === 'sale') return rate ? kr((t.qty * t.price! - (t.fee ?? 0)) * rate, 2) : '–'
  return kr(basis(t, data.value)?.times(t.qty), 2)
}
</script>
<template>
  <section class="stack">
    <div class="flex wrap trade-actions">
      <button class="primary" @click="edit()"><Plus />{{ tr('Legg til kjøp') }}</button>
      <button @click="modal = 'batch'"><ListPlus />{{ tr('Flere ESPP-kjøp samtidig') }}</button
      ><button v-if="!isDemo || touring" @click="modal = 'excel'">
        <FileSpreadsheet />{{ tr('Tidligere kalkulator') }}</button
      ><button v-if="!isDemo || touring" @click="modal = 'table'">
        <Table2 />{{ tr('Excel eller CSV') }}
      </button>
      <button @click="modal = 'paste'">{{ tr('Lim inn kjøp') }}</button><button @click="edit('sale')">
        <Minus />{{ tr('Registrer salg') }}</button
      ><button @click="edit('move')"><ArrowLeftRight />{{ tr('Flytt aksjer') }}</button>
    </div>
    <Rounds />
    <div class="card">
      <div class="between wrap">
        <label class="search"
          ><Search /><input
            type="search"
            v-model="term"
            :placeholder="tr('Søk etter dato, type eller bank')"
            :aria-label="tr('Søk i transaksjoner')" /></label
        ><select :aria-label="tr('Filtrer år')" class="fit" v-model="filter">
          <option :value="0">{{ tr('Alle år') }}</option>
          <option v-for="r in [...reports].reverse()" :key="r.y" :value="r.y">{{ r.y }}</option>
        </select>
      </div>
      <div class="scroll gap-top">
        <table>
          <thead>
            <tr>
              <th>{{ tr('Dato') }}</th>
              <th>Type</th>
              <th>Bank</th>
              <th>{{ tr('Antall') }}</th>
              <th>{{ tr('USD/aksje') }}</th>
              <th>USD/NOK</th>
              <th>{{ tr('Verdi') }} <Help name="basis" /></th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in list.slice(0, limit)" :key="t.id">
              <td>
                <button v-if="isBuy(t)" class="link" @click="viewLot(t.id)">
                  {{ date(t.day) }}</button><template v-else>{{ date(t.day) }}</template>
              </td>
              <td>
                <span class="tag" :class="{ green: t.kind === 'espp' }">{{ types[t.kind] }}</span><small
                  v-if="t.note"
                  class="clip"
                  :title="t.note"
                  >{{ t.note }}</small
                >
              </td>
              <td>
                <small v-if="isBuy(t) && hasTransfers">{{ tr('Bank ved kjøp') }}</small>{{ t.bank
                }}{{ t.to ? ' → ' + t.to : '' }}
              </td>
              <td>{{ t.kind === 'sale' ? '−' : '' }}{{ t.qty }}</td>
              <td>{{ money(t.kind === 'espp' ? market(data.espp[t.day]) : t.price) }}</td>
              <td>
                {{ t.kind === 'move' || t.basis ? '–' : fmt(t.fx ?? exchange(data, t.day)?.rate, 4)
                }}<small
                  v-if="!t.fx && !t.basis && t.kind !== 'move' && t.day !== exchange(data, t.day)?.date"
                  >{{ date(exchange(data, t.day)?.date) }}</small
                >
              </td>
              <td>
                <strong>{{ amount(t) }}</strong><small v-if="t.basis">{{ tr('Egen verdi') }}</small>
              </td>
              <td>
                <button class="icon" :aria-label="tr('Rediger ') + date(t.day)" @click="edit(t.kind, t)">
                  <Pencil />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="between gap-top">
        <small>{{ list.length }} {{ tr('transaksjoner') }}</small
        ><button v-if="limit < list.length" @click="limit += 50">{{ tr('Vis flere') }}</button>
      </div>
    </div>
    <p class="note">
      {{
        tr(
          'Alle direkte eide ACN-aksjer skal med. Verdien er inngangsverdi ved kjøp og netto salgssum ved salg. Salg følger FIFU på tvers av banker.',
        )
      }}
      <Help name="fifo" />
    </p>
  </section>
</template>
