<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
const props = defineProps<{ text: string; position?: number }>()
const highlight = ref<HTMLElement>()
const segment = computed(() => {
  const { position, text } = props
  if (position === undefined || !text) return [text, '', '']
  const left = Math.max(text.lastIndexOf('\n', Math.max(0, position - 1)) + 1, position - 80)
  const next = text.indexOf('\n', position)
  // Highlight the enclosing record if the expected property is absent.
  const block = text[position] === '{' || text.slice(position, next).endsWith(': {')
  const closing = block ? text.indexOf('\n' + text.slice(left, position) + '}', position) : -1
  const right =
    closing > 0 && closing - position < 700
      ? closing + position - left + 2
      : Math.min(next < 0 ? text.length : next, position + 140)
  return [text.slice(0, left), text.slice(left, right), text.slice(right)]
})
onMounted(async () => {
  await nextTick() // A parent dialog is displayed after child mount.
  const line = highlight.value
  const panel = line?.parentElement
  if (line && panel) {
    const margin = Math.max(12, (panel.clientHeight - line.offsetHeight) / 2)
    panel.scrollTop = line.offsetTop - margin
  }
})
</script>
<template>
  <pre
    tabindex="0">{{segment[0]}}<mark v-if="segment[1]" ref="highlight">{{segment[1]}}</mark>{{segment[2]}}</pre>
</template>
