<script setup lang="ts">
import { tr } from '../lib/i18n'
import { CalendarDays } from '@lucide/vue'
defineProps<{ years: number[]; allowAll?: boolean; label?: string }>()
const selected = defineModel<number>({ required: true })
</script>
<template>
  <label class="period-picker">
    <CalendarDays aria-hidden="true" />
    <select v-model="selected" :aria-label="label || tr('Inntektsår')">
      <option v-if="allowAll" :value="0">{{ tr('Alle år') }}</option>
      <option v-for="y in [...years].reverse()" :key="y" :value="y">{{ y }}</option>
    </select>
  </label>
</template>
