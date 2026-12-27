<script setup lang="ts">
import FilePreview from './FilePreview.vue'
import Dialog from './Dialog.vue'
import { FolderOpen } from '@lucide/vue'
import { close, invalidFile as fault } from '../state'
import { tr } from '../lib/i18n'
import FieldGuide from './FieldGuide.vue'
import FileExample from './FileExample.vue'
const emit = defineEmits<{ retry: [] }>()
function retry() {
  close()
  emit('retry')
}
</script>
<template>
  <Dialog v-if="fault" class="file-help" :title="tr('Kunne ikke åpne porteføljen')" wide @dismiss="close">
    <div class="stack">
      <div role="alert" class="bad">
        <b
          >{{ tr('Ugyldig fil') }} <code v-if="fault.path">· {{ fault.path }}</code></b
        >
        <span>{{ fault.hint }}</span>
      </div>
      <div class="file-panes">
        <section>
          <div class="sample-header">
            <h3 :title="fault.name">{{ tr('Din fil') }} · {{ fault.name }}</h3>
          </div>
          <FilePreview :text="fault.body" :position="fault.position" :aria-label="tr('Din fil')" />
          <small v-if="fault.partial">{{ tr('Bare et utdrag vises.') }}</small>
          <small class="sample-note">{{
            tr(
              'Ingen data er endret. Rett en kopi av filen og åpne den på nytt. Fjern private opplysninger før du deler innhold med andre eller en KI-tjeneste.',
            )
          }}</small>
          <button type="button" class="primary small example-download" @click="retry">
            <FolderOpen />{{ tr('Velg fil på nytt') }}
          </button>
        </section>
        <FileExample :positions="fault.positions" />
      </div>
      <FieldGuide />
    </div>
  </Dialog>
</template>
