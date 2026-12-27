<script setup lang="ts">
import { ref } from 'vue'
import Dialog from './Dialog.vue'
import { tr } from '../lib/i18n'
const open = ref(false)
const paragraphs = [
  'Jeg har laget ACN Skatt på eget initiativ, etter beste evne og med de beste intensjoner. Jeg bruker selv appen når jeg fyller ut skattemeldingen min.',
  'Appen er et hjelpemiddel for deg som eier aksjer i Accenture. Den gir ingen personlig skatterådgivning og er uavhengig av Accenture og Skatteetaten.',
  'Jeg kan ikke garantere at beregningene er riktige eller fullstendige. Det kan være feil i kurser, satser, registrerte handler eller min tolkning av reglene.',
  'Du har selv ansvar for opplysningene du leverer. Kontroller tallene mot dokumentasjonen fra banken og arbeidsgiveren din og mot Skatteetatens veiledning før du sender inn.',
  'Så langt gjeldende rett tillater det, fraskriver jeg meg ansvar for tap, kostnader eller andre følger av feil i appen eller bruk av beregningene.',
]
</script>
<template>
  <button type="button" class="link disclaimer" aria-haspopup="dialog" @click="open = true">
    {{ tr('Ansvarsfraskrivelse') }}
  </button>
  <Teleport to="body">
    <Dialog v-if="open" :title="tr('Ansvarsfraskrivelse')" @dismiss="open = false">
      <div class="disclaimer-copy">
        <p v-for="paragraph in paragraphs" :key="paragraph">{{ tr(paragraph) }}</p>
        <strong>Simen Keiland Fondevik</strong>
      </div>
    </Dialog>
  </Teleport>
</template>
