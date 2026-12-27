<script setup lang="ts">
import { computed, ref } from 'vue'
import { Download } from '@lucide/vue'
import { tr } from '../lib/i18n'
import { download } from '../lib/files'
import { examples, fullExample, type ExampleMode } from '../lib/examples'
import { examplePosition } from '../lib/diagnostics'
import FilePreview from './FilePreview.vue'

const props = defineProps<{ positions?: Record<ExampleMode, number | undefined> }>()
const mode = ref<ExampleMode>(
  props.positions?.simple == null && props.positions?.full != null ? 'full' : 'simple',
)
const modes = ['simple', 'full'] as const
const label = (m: ExampleMode) => (m === 'simple' ? tr('Enkelt') : tr('Fullstendig'))
const shortcuts = [
  {
    name: 'Vanlig salg',
    path: ['trades', fullExample.trades.findIndex((t) => t.kind === 'sale' && !t.picks)],
    hint: 'Alle 4 aksjene i det eldste kjøpet selges. Appen finner kjøpet automatisk.',
  },
  {
    name: 'Fordelt salg',
    path: ['trades', fullExample.trades.findIndex((t) => t.kind === 'sale' && t.picks)],
    hint: 'To kjøp har samme dato. Salget på 4 aksjer fordeles med 3 fra k2 og 1 fra k3 i feltet «picks».',
  },
  {
    name: 'Bankfordeling',
    path: ['dividendBanks'],
    hint: 'UBS betalte utbytte for 6 aksjer og DNB for 4. Bare UBS hadde V2A. Valget gjelder kun utbetalingen 14. februar 2025.',
  },
]
const selected = ref<number>()
const jump = computed(() => (selected.value === undefined ? undefined : shortcuts[selected.value]))
const position = computed(() =>
  jump.value ? examplePosition('full', jump.value.path) : props.positions?.[mode.value],
)
const sample = computed(() => examples[mode.value].text)
function select(m: ExampleMode) {
  mode.value = m
  selected.value = undefined
}
function save() {
  download(
    sample.value,
    mode.value === 'simple' ? 'ACN-eksempel-enkelt.json' : 'ACN-eksempel-fullstendig.json',
  )
}
</script>

<template>
  <section class="sample-file">
    <div class="sample-header">
      <h3>{{ tr('Eksempel') }}</h3>
      <div class="segment" role="group" :aria-label="tr('Velg eksempel')">
        <button
          type="button"
          v-for="m in modes"
          :key="m"
          :aria-pressed="mode === m"
          :class="{ active: mode === m }"
          @click="select(m)"
        >
          {{ label(m) }}
        </button>
      </div>
    </div>
    <FilePreview
      :key="mode + '-' + selected"
      :text="sample"
      :position="position"
      :aria-label="tr('Gyldig eksempel') + ' · ' + label(mode)"
    />
    <div v-if="mode === 'full'" class="sample-links" role="group" :aria-label="tr('Gå til i eksemplet')">
      <button
        v-for="(item, i) in shortcuts"
        class="link"
        type="button"
        :key="item.name"
        :aria-pressed="selected === i"
        @click="selected = selected === i ? undefined : i"
      >
        {{ tr(item.name) }}
      </button>
    </div>
    <small class="sample-note" aria-live="polite">{{
      jump
        ? tr(jump.hint)
        : mode === 'simple'
          ? tr('To ESPP-kjøp i UBS. Alle valgfrie felt er utelatt.')
          : tr(
              'Alle kjøpstyper, salg, flytting, V2A og en utelatt ESPP-runde. Velg en snarvei for å se hvor i filen det står.',
            )
    }}</small>
    <button class="small example-download" type="button" @click="save">
      <Download />{{ tr('Last ned eksempel') }}
    </button>
  </section>
</template>
