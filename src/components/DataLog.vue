<script setup lang="ts">
import { tr } from '../lib/i18n'
import { health, history, sourceNames, lastChecked } from '../lib/freshness'
import { date, fmt } from '../lib/model'
const version = __VERSION__
const online = location.protocol.startsWith('http')
</script>
<template>
  <div class="card">
    <div class="between wrap">
      <h2>{{ tr('Oppdateringer') }}</h2>
      <a v-if="online" href="./ACN-Skatt.html" download="ACN-Skatt.html">{{
        tr('Last ned frakoblet versjon ↓')
      }}</a>
    </div>
    <details>
      <summary>{{ tr('Fellesdata ·') }} {{ date(lastChecked) }} · ACN Skatt {{ version }}</summary>
      <p class="note">
        {{
          tr(
            'Siste observasjon kan være en annonsert betaling eller en årlig sats. En strek betyr at ingen automatisk kontroll er loggført.',
          )
        }}
      </p>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ tr('Kilde') }}</th>
              <th>{{ tr('Sist forsøkt') }}</th>
              <th>{{ tr('Sist kontrollert') }}</th>
              <th>{{ tr('Siste observasjon') }}</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, k) in health" :key="k">
              <td>{{ sourceNames[k] }}</td>
              <td>{{ date(s.attempt ?? undefined) }}</td>
              <td>{{ date(s.checked ?? undefined) }}</td>
              <td>{{ date(s.latest) }}</td>
              <td>
                <span class="tag" :class="{ warn: s.failures }">{{
                  s.failures ? tr('Feil på rad · ') + s.failures : s.checked ? 'OK' : tr('Startdata')
                }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="!history.length" class="note">
        {{ tr('Første datasett. Nye verdier vises her etter neste oppdatering.') }}
      </div>
      <details v-for="(change, i) in history" :key="i">
        <summary>
          {{ date(change.day) }} · {{ sourceNames[change.source] }} · {{ change.entries.length
          }}<span v-if="change.manual"> · {{ tr('Manuell rettelse') }}</span>
        </summary>
        <div class="line" v-for="v in change.entries" :key="v.name">
          <span>{{ v.name }}</span
          ><strong
            ><s v-if="v.old !== null">{{ fmt(v.old, 6, 0) }}</s> {{ fmt(v.value, 6, 0) }}</strong
          >
        </div>
      </details>
    </details>
  </div>
</template>
