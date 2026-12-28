<script setup lang="ts">
import { tr } from '../lib/i18n'
const groups = [
  {
    heading: 'Obligatoriske felt',
    rows: [
      ['format', 'Skal være "acn-skatt". Viser hvilken app filen tilhører.'],
      ['version', 'Filformatets versjon er tallet 1. Appen har eget versjonsnummer.'],
      ['trades', 'Kjøp, salg og flyttinger. Bruk [] for en tom portefølje.'],
      ['certificates', 'V2A-fritak per bank. Bruk [] hvis du ikke har fritak.'],
    ],
  },
  {
    heading: 'Valgfrie felt',
    rows: [
      ['skipped', 'Kjøpsrunder du bekreftet at du sto over. Appen slutter å varsle om disse datoene.'],
      [
        'dividendBanks',
        'Etter en flytting kan du oppgi hvilken bank som betalte utbyttet for hver aksje. Datoen er utbetalingsdatoen. Utelat feltet når fordelingen før ex-dato stemmer.',
      ],
    ],
  },
  {
    heading: 'Handler · trades',
    rows: [
      ['id', 'Unik tekst som identifiserer handelen.'],
      ['kind', 'Type handel. Bruk espp, buy, reinvest, rsu, veip, sale eller move.'],
      ['day', 'Handelsdato på formen ÅÅÅÅ-MM-DD.'],
      ['qty', 'Antall hele aksjer. Bruk et positivt tall uten anførselstegn.'],
      ['bank', 'Banken handelen ble gjort i. Ved flytting er dette avsenderen.'],
      ['to', 'Mottakerbank. Kreves ved flytting.'],
      ['price', 'Pris per aksje i USD. Kreves ved salg, ordinære kjøp, reinvestering og VEIP.'],
      ['fee', 'Valgfritt gebyr for hele handelen i USD.'],
      ['fx', 'Egen USD/NOK-kurs for handelen. Utelat feltet for å bruke felles kurs.'],
      ['basis', 'Inngangsverdi per aksje i NOK. Kreves for RSU og kjøp før 2006.'],
      [
        'picks',
        'Fordeling ved delsalg av kjøp fra samme dato. Hver post viser hvilket kjøp (id) og hvor mange aksjer (qty) du valgte.',
      ],
      ['note', 'Valgfritt notat på inntil 500 tegn.'],
    ],
  },
  {
    heading: 'Fritak · certificates',
    rows: [
      ['bank', 'Banken som har bekreftet V2A-fritaket.'],
      ['from', 'Første dag fritaket gjelder.'],
      ['until', 'Siste dag fritaket gjelder. Utelates når du bruker foreslått utløpsdato.'],
      [
        'active',
        'Enkelte eldre filer angir aktiveringsdatoen separat. Ved neste lagring bruker appen from og until.',
      ],
    ],
  },
  {
    heading: 'Bankfordeling · dividendBanks',
    description:
      'I den sammensatte porteføljen lå 940 aksjer hos UBS før ex-dato. Fire ble flyttet til DNB. Den 14. februar betalte UBS utbytte for 936 aksjer og DNB for 4. Bare UBS hadde V2A. Fordelingen påvirker anslått kildeskatt for den utbetalingen. Brutto utbytte og skjerming er uendret.',
    rows: [
      ['bank', 'Bank som utbetalte utbyttet.'],
      ['qty', 'Antall aksjer banken betalte utbytte for.'],
    ],
  },
]
const protectedFile = {
  heading: 'Filer med passord',
  rows: [
    ['format', 'En fil med passord har formatet «acn-locked». Appen åpner porteføljen med passordet ditt.'],
    ['version', 'Versjon av formatet for passordbeskyttelse.'],
    ['iterations', 'Antall runder appen bruker for å lage en nøkkel fra passordet.'],
    ['salt', 'Tilfeldig verdi som brukes sammen med passordet.'],
    ['iv', 'Tilfeldig startverdi for krypteringen.'],
    ['data', 'Den krypterte porteføljen. La alle feltene i den passordbeskyttede filen stå urørt.'],
  ],
}
</script>
<template>
  <div class="field-reference">
    <div class="guide-columns">
      <section v-for="group in groups.slice(0, 2)" :key="group.heading">
        <h3>{{ tr(group.heading) }}</h3>
        <dl>
          <div v-for="[name, text] in group.rows" :key="name">
            <dt>
              <code>{{ name }}</code>
            </dt>
            <dd>{{ tr(text) }}</dd>
          </div>
        </dl>
      </section>
    </div>
    <details>
      <summary>{{ tr('Mer om handler, V2A, bankfordeling og filer med passord') }}</summary>
      <p class="note">{{ tr('Alle datoer skrives som ÅÅÅÅ-MM-DD. Bruk punktum som desimaltegn.') }}</p>
      <section v-for="group in groups.slice(2)" :key="group.heading">
        <h3>{{ tr(group.heading) }}</h3>
        <dl>
          <div v-for="[name, text] in group.rows" :key="name">
            <dt>
              <code>{{ name }}</code>
            </dt>
            <dd>{{ tr(text) }}</dd>
          </div>
        </dl>
        <p class="note" v-if="group.description">{{ tr(group.description) }}</p>
      </section>
      <section>
        <h3>{{ tr(protectedFile.heading) }}</h3>
        <dl>
          <div v-for="[name, text] in protectedFile.rows" :key="name">
            <dt>
              <code>{{ name }}</code>
            </dt>
            <dd>{{ tr(text) }}</dd>
          </div>
        </dl>
      </section>
    </details>
  </div>
</template>
