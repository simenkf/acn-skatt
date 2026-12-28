<script setup lang="ts">
import { Undo2 } from '@lucide/vue'
import { tr } from '../lib/i18n'
import { closeMode, paymentMode, resetMethods, closeCount, dividendCount } from '../state'
</script>

<template>
  <section class="card stack tight methods">
    <h2>{{ tr('Prøv alternative beregningsmetoder') }}</h2>
    <small>{{ tr('Valgene gjelder bare i denne økten og lagres ikke i porteføljefilen.') }}</small>
    <div class="method">
      <button
        type="button"
        role="switch"
        :aria-checked="closeMode"
        aria-describedby="close-info close-impact"
        @click="closeMode = !closeMode"
      >
        {{ tr('Bruk sluttkurs ved ESPP-kjøp') }}
      </button>
      <small id="close-info">{{
        tr(
          'Vi bruker normalt snittet av høyeste og laveste kurs på handelsdagen, slik ESPP-programmet beregner markedsverdien. Prøv sluttkurs for å sammenligne med Excel-kalkulatoren. Egne kurser og dokumenterte inngangsverdier beholdes.',
        )
      }}</small>
      <small id="close-impact" class="impact" aria-live="polite">
        <template v-if="closeCount"
          >{{ tr('ESPP-kjøp med annet kursgrunnlag:') }} {{ closeCount }}</template
        >
        <template v-else>{{ tr('Dette valget påvirker ikke beregningene for din portefølje.') }}</template>
      </small>
    </div>
    <div class="method">
      <button
        type="button"
        role="switch"
        :aria-checked="paymentMode"
        aria-describedby="pay-info pay-impact"
        @click="paymentMode = !paymentMode"
      >
        {{ tr('Bruk utbetalingsdato for skatt på utbytte') }}
      </button>
      <small id="pay-info">{{
        tr(
          'Appen bruker normalt ex-dato for inntektsår og norsk skattesats fordi det da er avklart hvem som har rett til utbyttet. Velg utbetalingsdato for å sammenligne. Valutakurs, irsk kildeskatt og mottatt utbytte følger alltid utbetalingsdatoen.',
        )
      }}</small>
      <small id="pay-impact" class="impact" aria-live="polite">
        <template v-if="dividendCount"
          >{{ tr('Utbytter med annet inntektsår eller annen sats:') }} {{ dividendCount }}</template
        >
        <template v-else>{{ tr('Dette valget påvirker ikke beregningene for din portefølje.') }}</template>
      </small>
    </div>
    <button v-if="closeMode || paymentMode" type="button" class="link" @click="resetMethods">
      <Undo2 />{{ tr('Tilbakestill til standard') }}
    </button>
  </section>
</template>
