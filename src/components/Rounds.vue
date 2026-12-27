<script setup lang="ts">
import { tr } from '../lib/i18n'
import { book, commit, daySuggestion, edit, missingRounds } from '../state'
import { date, rounds } from '../lib/model'
function skip(d: string, undo = false) {
  const skipped = book.value.skipped || []
  commit({ ...book.value, skipped: undo ? skipped.filter((x) => x !== d) : [...skipped, d] })
}
function add(d: string) {
  edit()
  daySuggestion.value = d
}
</script>
<template>
  <details v-if="missingRounds.length" class="card rounds">
    <summary>
      ESPP · {{ missingRounds.length }}
      {{ missingRounds.length === 1 ? tr('mulig manglende kjøp') : tr('mulige manglende kjøp') }}
    </summary>
    <p class="note">
      {{ tr('Vi sjekker rundene mellom registrerte kjøp og siste runde. En pause er helt i orden.') }}
    </p>
    <div v-for="d in missingRounds" :key="d" class="line wrap">
      <span
        >{{ date(d) }} <small v-if="d === rounds[0]">{{ tr('Siste runde') }}</small></span
      >
      <div class="flex wrap">
        <button class="small" @click="skip(d)">{{ tr('Deltok ikke') }}</button><button
          class="small"
          @click="add(d)"
        >
          {{ tr('Registrer kjøp') }}
        </button>
      </div>
    </div>
    <div v-for="d in book.skipped" :key="d" class="line">
      <span>{{ date(d) }} {{ tr('· Deltok ikke') }}</span
      ><button class="link" @click="skip(d, true)">{{ tr('Angre') }}</button>
    </div>
  </details>
</template>
