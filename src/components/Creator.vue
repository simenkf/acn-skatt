<script setup lang="ts">
import { Mail } from '@lucide/vue'
import { tr } from '../lib/i18n'
const author = 'Simen Keiland Fondevik'

// Basic protection against address harvesters. No persistent address in markup
// and no portfolio details in the mail request.
function contact(event: MouseEvent) {
  if (!event.isTrusted) return
  const names = author.toLowerCase().split(' ')
  const link = document.createElement('a')
  link.href = 'mailto:' + names[0] + '.' + names.at(-1) + atob('QGFjY2VudHVyZS5jb20=')
  link.click()
}
</script>
<template>
  <span class="creator">
    {{ tr('Laget av') }}
    <button
      class="link"
      type="button"
      :title="tr('Åpne e-postprogrammet')"
      :aria-label="tr('Send e-post til') + ' ' + author"
      @click="contact"
    >
      <Mail aria-hidden="true" /> {{ author }}
    </button>
  </span>
</template>
