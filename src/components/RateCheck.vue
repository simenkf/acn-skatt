<script setup lang="ts">
import { rateUrl } from '../lib/help'
import { tr } from '../lib/i18n'
import Creator from './Creator.vue'
</script>
<template>
  <a :href="rateUrl" rel="noopener noreferrer" target="_blank">{{
    tr('Sjekk om Skatteetaten har publisert renten.')
  }}</a>
  {{ tr('Hvis renten er publisert, men fortsatt mangler i ACN Skatt,') }}
  <Creator guide>{{ tr('send en e-post til utvikleren') }}</Creator>
</template>
