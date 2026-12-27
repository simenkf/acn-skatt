<script setup lang="ts">
import { tr } from '../lib/i18n'
import { upcoming as d } from '../lib/dividends'
import { today, date, money } from '../lib/model'
</script>
<template>
  <div class="card next-payment" v-if="d">
    <div>
      <div class="eyebrow">
        {{ d.p.ex > today ? tr('Neste annonserte utbytte') : tr('Utbytte på vei') }}
      </div>
      <h2>{{ date(d.p.pay) }}</h2>
      <small
        >{{ tr('Ex-dato') }} {{ date(d.p.ex) }} · {{ d.p.n }} {{ tr('aksjer ×') }}
        {{ money(d.p.usd) }}</small
      >
    </div>
    <div>
      <small>{{ tr('Brutto USD') }}</small
      ><strong>{{ money(d.p.dollars) }}</strong>
    </div>
    <div>
      <small>{{ tr('Anslått etter irsk trekk') }}</small
      ><strong>{{ money(d.net) }}</strong>
    </div>
    <small class="span"
      >{{
        d.p.ex > today
          ? tr('Anslaget endres hvis du handler før ex-datoen.')
          : tr('Basert på antallet rett før ex-datoen.')
      }}
      {{ tr('Vi bruker registrert V2A. Beløpet er ennå ikke med i mottatt utbytte.') }}</small
    >
  </div>
</template>
