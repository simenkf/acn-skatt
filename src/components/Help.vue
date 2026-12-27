<script setup lang="ts">
import { tr } from '../lib/i18n'
import { ref } from 'vue'
import { CircleHelp } from '@lucide/vue'
import Dialog from './Dialog.vue'
import { help } from '../lib/help'
defineProps<{ name: keyof typeof help }>()
const open = ref(false)
</script>
<template>
  <button
    type="button"
    class="hint icon"
    :aria-label="tr(help[name][0])"
    :title="tr(help[name][0])"
    @click.stop.prevent="open = true"
  >
    <CircleHelp />
  </button>
  <Teleport to="body"
    ><Dialog v-if="open" :title="tr(help[name][0])" @dismiss="open = false"
      ><p v-for="p in help[name].slice(1)" :key="p">{{ tr(p) }}</p></Dialog
    ></Teleport
  >
</template>
