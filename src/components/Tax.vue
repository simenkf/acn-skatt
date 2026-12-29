<script setup lang="ts">
import Calculation from './Calculation.vue'
import { tr } from '../lib/i18n'
import { ref, computed } from 'vue'
import { Check, Plus, Undo2, ShieldCheck } from '@lucide/vue'
import PaymentBanks from './PaymentBanks.vue'
import Certificates from './Certificates.vue'
import { taxTotals } from '../lib/estimates'
import { bankList, ordered, book, deductions, temporaryV2A, reports } from '../state'
import { date, fmt, kr, year } from '../lib/model'
import YearPicker from './YearPicker.vue'

const selected = ref(0)
const rows = computed(() =>
  deductions.value.filter((d) => !selected.value || year(d.p.pay) === selected.value).reverse(),
)
const totals = computed(() => taxTotals(rows.value))
const chosenReport = computed(() => reports.value.find((r) => r.y === selected.value))
const period = computed(() => selected.value || tr('Alle år'))
const moved = (ex: string, pay: string) =>
  ordered.value.some((t) => t.kind === 'move' && t.day >= ex && t.day <= pay)
function toggle(d: string) {
  if (temporaryV2A.value.has(d)) temporaryV2A.value.delete(d)
  else temporaryV2A.value.add(d)
}
</script>
<template>
  <section class="stack">
    <div class="between wrap">
      <span class="eyebrow">{{ tr('Irsk kildeskatt ·') }} {{ period }}</span>
      <YearPicker
        v-model="selected"
        :years="reports.filter((r) => r.lines.length || r.received.length).map((r) => r.y)"
        allow-all
        :label="tr('År for kildeskatt')"
      />
    </div>
    <div class="grid2 taxcards">
      <div class="card">
        <h3>{{ tr('Anslått betalt kildeskatt') }}</h3>
        <strong>{{ kr(totals.nok) }}</strong><small
          >{{ fmt(totals.usd, 0) }} USD · {{ rows.length }}
          {{ rows.length === 1 ? tr('utbetaling') : tr('utbetalinger') }}</small
        >
        <Calculation :year="chosenReport" :metrics="['paid']" />
      </div>
      <div class="card avoided">
        <h3><ShieldCheck /> {{ tr('Spart med V2A') }}</h3>
        <strong>{{ kr(totals.savedNok) }}</strong><small
          >{{ fmt(totals.savedUsd, 0) }} {{ tr('USD · beregnet unngått trekk') }}</small
        >
        <Calculation :year="chosenReport" :metrics="['saved']" />
      </div>
    </div>
    <div v-if="temporaryV2A.size" class="notice between wrap">
      <span>{{
        tr('Midlertidige V2A-valg gjelder bare i denne økten. De påvirker også avkastningen i oversikten.')
      }}</span><button class="small" @click="temporaryV2A.clear()">
        <Undo2 />{{ tr('Nullstill midlertidige valg') }}
      </button>
    </div>
    <Certificates />
    <div class="card stack">
      <div>
        <h2>{{ tr('Trekk per utbetaling') }}</h2>
        <p class="note">
          {{
            tr(
              'Klikk på «Bruk V2A» for å sette trekket til null for én utbetaling i denne økten. Overstrøket beløp viser trekket uten fritak.',
            )
          }}
        </p>
      </div>
      <div class="scroll" v-if="rows.length">
        <table class="tax-grid">
          <thead>
            <tr>
              <th>{{ tr('Utbetalt') }}</th>
              <th>{{ tr('Brutto USD') }}</th>
              <th>V2A</th>
              <th>{{ tr('Trekk USD') }}</th>
              <th>{{ tr('Trekk NOK') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in rows" :key="d.p.pay">
              <td>{{ date(d.p.pay) }}</td>
              <td>{{ fmt(d.p.dollars) }}</td>
              <td>
                <div v-if="d.invalid" class="notice">{{ tr('Kontroller bankbeholdningen') }}</div>
                <div v-else v-for="row of d.rows" :key="row.key" class="v2a-row">
                  <small v-if="bankList.length > 1 || book.dividendBanks?.[d.p.pay]"
                    >{{ row.bank }} · {{ row.n }}</small
                  >
                  <span v-if="row.certified" class="tag green"><Check />{{ tr('Registrert') }}</span>
                  <button
                    v-else-if="row.standard"
                    class="small"
                    :class="{ temporary: row.temp }"
                    :aria-pressed="row.temp"
                    @click="toggle(row.key)"
                    :aria-label="
                      (row.temp ? tr('Angre V2A ') : tr('Bruk V2A ')) +
                      date(d.p.pay) +
                      (bankList.length > 1 ? ' ' + row.bank : '')
                    "
                  >
                    <template v-if="row.temp"><Undo2 />{{ tr('Kun i økten') }}</template>
                    <template v-else><Plus />{{ tr('Bruk V2A') }}</template>
                  </button>
                  <span v-else>–</span>
                  <small v-if="d.rows.length > 1">{{ fmt(row.usd) }} USD</small>
                </div>
                <PaymentBanks
                  v-if="moved(d.p.ex, d.p.pay) || book.dividendBanks?.[d.p.pay]"
                  :deduction="d"
                />
              </td>
              <td>
                <s v-if="d.standard && d.usd && !d.usd.eq(d.standard)">{{ fmt(d.standard) }}</s><b>{{
                  fmt(d.usd)
                }}</b>
              </td>
              <td>{{ fmt(d.paidNok) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else>{{ tr('Ingen utbetalinger i valgt periode.') }}</p>
      <p class="note">
        {{
          tr(
            'Anslagene bruker 25 % uten V2A fra 2020 og 20 % fra høsten 2009 til 2019. Trekket per bank avrundes til cent før omregning. Sammenlign med bankens oppgave. Skjermingen er uendret.',
          )
        }}
      </p>
      <p v-if="rows.some((d) => !d.standard || d.paidNok === null)" class="notice">
        {{ tr('Strek betyr at det mangler kurs eller grunnlag for irsk kildeskatt.') }}
      </p>
      <a
        href="https://www.revenue.ie/en/companies-and-charities/dividend-withholding-tax/exemptions-for-non-residents.aspx"
        target="_blank"
        rel="noreferrer"
        >{{ tr('Om fritak og V2A hos Irish Revenue ↗') }}</a
      >
    </div>
  </section>
</template>
