<script setup lang="ts">
import { tr } from '../lib/i18n'
import { ref, useId, onMounted, onUnmounted } from 'vue'
import { CircleHelp } from '@lucide/vue'
import { date } from '../lib/model'
defineProps<{ stock: string; fx?: string }>()
const id = useId()
const holder = ref<HTMLElement>()
const visible = ref(false)
const pinned = ref(false)
const below = ref(false)
function reveal() {
  if (holder.value) below.value = holder.value.getBoundingClientRect().top < 168
  visible.value = true
}
function dismiss() {
  visible.value = false
  pinned.value = false
}
function pin() {
  if (pinned.value) dismiss()
  else {
    reveal()
    pinned.value = true
  }
}
function outside(e: Event) {
  if (!holder.value?.contains(e.target as Node)) dismiss()
}
function keydown(e: KeyboardEvent) {
  if (e.key === 'Escape') dismiss()
}
onMounted(() => {
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', keydown)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('keydown', keydown)
})
</script>
<template>
  <span
    class="quote-dates"
    ref="holder"
    @pointerenter="$event.pointerType === 'mouse' && reveal()"
    @pointerleave="!pinned && (visible = false)"
  >
    <button
      class="icon hint"
      type="button"
      :aria-expanded="visible"
      :aria-controls="id"
      :aria-describedby="visible ? id : undefined"
      :aria-label="tr('Datoer for aksjekurs og valutakurs')"
      @focus="reveal"
      @blur="dismiss"
      @click="pin"
    >
      <CircleHelp />
    </button>
    <span class="quote-popover" :class="{ below }" v-show="visible" :id="id" role="tooltip">
      <span
        >{{ tr('ACN · sluttkurs') }} <b>{{ date(stock) }}</b></span
      >
      <span
        >USD/NOK <b>{{ fx ? date(fx) : tr('Mangler') }}</b></span
      >
    </span>
  </span>
</template>
