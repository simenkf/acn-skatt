<script setup lang="ts">
import type { Gap } from '../lib/engine'
import { rateOverdue } from '../lib/freshness'
import { tr } from '../lib/i18n'
import { date, labels, nowYear, today } from '../lib/model'
import { patch, touring } from '../state'
import RateCheck from './RateCheck.vue'

defineProps<{ gap: Gap }>()
</script>
<template>
  <div class="notice between wrap">
    <span v-if="gap.kind === 'rates' && +gap.key === nowYear">
      {{ tr('Året er ikke avsluttet. Endelig skjermingsrente kommer normalt i januar året etter.') }}
    </span>
    <span v-else-if="gap.kind === 'rates'">
      {{ tr('Vi mangler skjermingsrenten for') }} {{ gap.key }}.
      {{ tr('Uten den kan vi ikke beregne skjermingen for aksjene du beholdt ved årsskiftet.') }}
      <RateCheck v-if="rateOverdue(+gap.key)" />
      <template v-else>
        {{ tr('Skatteetaten publiserer normalt renten i løpet av januar.') }}
      </template>
    </span>
    <span v-else-if="gap.kind === 'fx' && gap.key > today">
      {{ tr('Vi venter på USD/NOK for utbetalingsdatoen') }} {{ date(gap.key) }}.
    </span>
    <span v-else>{{ tr('Mangler') }}: {{ labels[gap.kind] }} · {{ date(gap.key) }}</span>
    <button
      v-if="!touring && !(gap.kind === 'fx' && gap.key > today)"
      class="link"
      @click="patch(gap.kind, gap.key)"
    >
      {{ gap.kind === 'rates' ? tr('Legg inn midlertidig rente') : tr('Legg inn midlertidig verdi') }}
    </button>
  </div>
</template>
