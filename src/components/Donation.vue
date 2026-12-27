<script setup lang="ts">
import { Copy, Heart } from '@lucide/vue'
import { ref } from 'vue'
import vipps from '../assets/vipps.svg'
import { tr } from '../lib/i18n'
import Dialog from './Dialog.vue'

const phone = ref('')
const copied = ref(false)

function open(event: MouseEvent) {
  if (!event.isTrusted) return
  copied.value = false
  // Deter simple harvesters only; the offline app cannot keep this secret.
  phone.value = atob('OTcxMDM5ODM=')
}

async function copy() {
  try {
    await navigator.clipboard.writeText(phone.value)
    copied.value = true
  } catch {
    window.prompt(tr('Kopier nummer'), phone.value)
  }
}
</script>
<template>
  <button type="button" class="link donation" aria-haspopup="dialog" @click="open">
    <Heart aria-hidden="true" />{{ tr('Spander en kaffe') }}
  </button>
  <Teleport to="body">
    <Dialog v-if="phone" :title="tr('Spander en kaffe')" @dismiss="phone = ''">
      <div class="stack">
        <strong>{{ tr('ACN Skatt er gratis, og det skal den fortsette å være.') }}</strong>
        <p>
          {{
            tr(
              'Har appen spart deg for litt tid med skattemeldingen, kan du gjerne spandere en kaffe på meg. Det er helt frivillig!',
            )
          }}
        </p>
        <div class="between wrap">
          <img :src="vipps" alt="Vipps" width="72" />
          <strong>{{ phone.match(/../g)?.join(' ') }}</strong>
          <button type="button" @click="copy">
            <Copy aria-hidden="true" /><span aria-live="polite">{{
              copied ? tr('Kopiert') : tr('Kopier nummer')
            }}</span>
          </button>
        </div>
      </div>
    </Dialog>
  </Teleport>
</template>
