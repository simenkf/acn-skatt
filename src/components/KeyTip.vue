<script setup lang="ts">
defineProps<{ keys: string; label?: string }>()
</script>
<template>
  <span class="keytip" aria-hidden="true"
    >{{ label }}<kbd>{{ keys }}</kbd></span
  >
</template>
