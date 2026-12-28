<script setup lang="ts">
import { tr } from '../lib/i18n'
import { onMounted, onBeforeUnmount, ref, useId } from 'vue'
import { X } from '@lucide/vue'
defineProps<{ title: string; wide?: boolean }>()
const emit = defineEmits<{ dismiss: [] }>()
const dialog = ref<HTMLDialogElement>()
const id = useId()
onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
function click(e: MouseEvent) {
  if (!dialog.value || e.target !== dialog.value) return
  const r = dialog.value.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    emit('dismiss')
}
</script>
<template>
  <dialog
    ref="dialog"
    :class="{ wide }"
    :aria-labelledby="id"
    @cancel.prevent="emit('dismiss')"
    @click="click"
  >
    <div class="dialog-head">
      <h2 :id="id">{{ title }}</h2>
      <button type="button" class="icon" :aria-label="tr('Lukk')" @click="emit('dismiss')"><X /></button>
    </div>
    <div class="dialog-content"><slot /></div>
  </dialog>
</template>
