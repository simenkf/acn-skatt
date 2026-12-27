<script setup lang="ts">
import { Languages } from '@lucide/vue'
import { language, setLanguage } from '../lib/i18n'
</script>
<template>
  <button
    class="lang"
    @click="setLanguage(language === 'nb' ? 'en' : 'nb')"
    :aria-label="language === 'nb' ? 'Switch to English' : 'Bytt til norsk'"
    :title="language === 'nb' ? 'English' : 'Norsk'"
  >
    <Languages />{{ language === 'nb' ? 'EN' : 'NO' }}
  </button>
</template>
