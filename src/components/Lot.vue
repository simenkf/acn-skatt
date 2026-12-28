<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed, ref } from 'vue'
import { lotId, reports, close, book } from '../state'
import { kr, date, types } from '../lib/model'
import type { Line } from '../lib/engine'
import Dialog from './Dialog.vue'
const buy = computed(() => book.value.trades.find((t) => t.id === lotId.value))
const perShare = ref(false)
const rows = computed(() =>
  reports.value.flatMap((r) =>
    r.lines.filter((l) => l.buy.id === lotId.value).map((line) => ({ y: r.y, line })),
  ),
)
const columns = ['opening', 'earned', 'used', 'offset', 'expired', 'closing'] as const
function value(line: Line, k: (typeof columns)[number]) {
  const total = line[k]
  return kr(perShare.value ? total?.div(line.n) : total, 2)
}
</script>
<template>
  <Dialog v-if="buy" wide :title="tr('Kjøpets historikk')" @dismiss="close">
    <div class="between wrap">
      <div>
        <b>{{ date(buy.day) }} · {{ types[buy.kind] }} · {{ buy.qty }} {{ tr('aksjer') }}</b>
        <small>{{ tr('Bank ved kjøp') }} · {{ buy.bank }}</small>
      </div>
      <div class="segment" role="group" :aria-label="tr('Vis beløp')">
        <button :class="{ active: !perShare }" :aria-pressed="!perShare" @click="perShare = false">
          {{ tr('Hele raden') }}
        </button>
        <button :class="{ active: perShare }" :aria-pressed="perShare" @click="perShare = true">
          {{ tr('Per aksje') }}
        </button>
      </div>
    </div>
    <p class="note">
      {{
        tr(
          'Ved delsalg vises solgte aksjer og resten av kjøpet på egne rader. En strek betyr at en verdi mangler.',
        )
      }}
    </p>
    <div class="scroll gap-top">
      <table>
        <thead>
          <tr>
            <th>{{ tr('År') }}</th>
            <th>{{ tr('Antall') }}</th>
            <th>{{ tr('Fra før') }}</th>
            <th>{{ tr('Ny') }}</th>
            <th>{{ tr('Brukt utb.') }}</th>
            <th>{{ tr('Brukt salg') }}</th>
            <th>{{ tr('Bortfalt') }}</th>
            <th>{{ tr('Videre') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="{ y, line } in rows" :key="y + '-' + (line.sale?.id ?? line.priorSale?.id ?? '')">
            <td>
              {{ y
              }}<small v-if="line.sale || line.priorSale"
                >{{ tr('Solgt ') }}{{ date((line.sale ?? line.priorSale)?.day) }}</small
              >
            </td>
            <td>{{ line.n }}</td>
            <td v-for="k in columns" :key="k">{{ value(line, k) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </Dialog>
</template>
