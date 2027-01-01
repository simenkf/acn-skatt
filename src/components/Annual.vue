<script setup lang="ts">
import Disclaimer from './Disclaimer.vue'
import Calculation from './Calculation.vue'
import { tr } from '../lib/i18n'
import { lastChecked } from '../lib/freshness'
import { computed, nextTick, ref } from 'vue'
import { Copy, ArrowRight, Printer, ArrowUpRight, TriangleAlert } from '@lucide/vue'
import {
  viewLot,
  deductions,
  changes,
  closeMode,
  paymentMode,
  data,
  page,
  patch,
  go,
  reports,
  report,
  toast,
  selected,
  inventory,
} from '../state'
import { date, fmt, kr, labels, money, nowYear, today } from '../lib/model'
import { appliedShield, total } from '../lib/engine'
import { reportFields } from '../lib/reportFields'
import Help from './Help.vue'
import Dialog from './Dialog.vue'
import Plot from './Plot.vue'
import Tax from './Tax.vue'
import YearPicker from './YearPicker.vue'
import Dividends from './Dividends.vue'
import MissingValue from './MissingValue.vue'
const dividendYear = ref(selected.value)
const r = computed(() =>
  page.value === 'div'
    ? (reports.value.find((a) => a.y === dividendYear.value) ?? report.value)
    : report.value,
)
const deductionsByDay = computed(() => new Map(deductions.value.map((d) => [d.p.pay, d])))
const displayedPayouts = computed(() => (page.value === 'div' ? r.value!.received : r.value!.payouts))
const sold = computed(() => r.value!.lines.filter((l) => l.sale))
const banks = computed(() => {
  const names = new Set([...r.value!.banks].filter(([, n]) => n > 0).map(([name]) => name))
  for (const l of sold.value) if (l.sale) names.add(l.sale.bank)
  for (const payout of r.value!.payouts) {
    const deduction = deductionsByDay.value.get(payout.pay)
    if (deduction) for (const row of deduction.rows) names.add(row.bank)
    else for (const [name, n] of payout.banks) if (n > 0) names.add(name)
  }
  return [...names]
})
const usd = ref(false)
const fields = computed(() => reportFields(r.value!, usd.value))
const available = computed(() => total([r.value!.opening, r.value!.earned]))
const shield = computed(() => {
  const a = r.value!
  return [
    [tr('Fremført fra tidligere år'), a.opening],
    [tr('Årets nye skjerming'), a.earned],
    [tr('Tilgjengelig totalt'), available.value],
    [tr('Brukt på utbytte'), a.used],
    [tr('Brukt på gevinst'), a.offset],
    [tr('Bortfalt ved salg'), a.expired],
    [tr('Til neste år'), a.closing],
  ] as const
})
const values = computed(() =>
  reports.value
    .filter((a) => a.y <= selected.value)
    .flatMap((a) => {
      const used = appliedShield(a)
      if (!a.closing || !used) return []
      return [{ label: String(a.y), v: +a.closing.plus(used), parts: [+a.closing, +used] as const }]
    }),
)
const version = __VERSION__
const compact = ref(false)
const printOpen = ref(false)
// The year-end value uses the exchange rate on 1 January of the following year.
const reportChanges = computed(() => {
  const y = r.value?.y
  if (!y) return []
  return changes.value.filter(
    (c) =>
      +c.key.slice(0, 4) <= y ||
      (c.kind === 'fx' &&
        (c.key === y + 1 + '-01-01' ||
          reports.value.some((a) => a.y <= y && a.payouts.some((p) => p.fx?.date === c.key)))),
  )
})
const temporaryReport = computed(
  () =>
    reportChanges.value.length > 0 || r.value?.payouts.some((p) => deductionsByDay.value.get(p.pay)?.temp),
)
async function print() {
  printOpen.value = false
  await nextTick()
  window.print()
}

async function copy(n: string, label: string) {
  try {
    await navigator.clipboard.writeText(n)
    toast(label + tr(' er kopiert.'))
  } catch {
    window.prompt(tr('Kopier beløpet'), n)
  }
}
</script>
<template>
  <template v-if="r">
    <Tax v-if="page === 'tax'" />
    <section class="stack annual" v-else :class="{ compact: compact && page === 'report' }">
      <template v-if="page === 'report'">
        <Teleport to="#page-actions">
          <button
            class="print-trigger"
            :aria-label="tr('Skriv ut / PDF')"
            :title="tr('Skriv ut / PDF')"
            aria-haspopup="dialog"
            @click="printOpen = true"
          >
            <Printer /><span>{{ tr('Skriv ut / PDF') }}</span>
          </button>
        </Teleport>
        <Teleport to="body">
          <Dialog v-if="printOpen" :title="tr('Skriv ut / PDF') + ' · ' + r.y" @dismiss="printOpen = false">
            <div class="stack print-choice">
              <label
                >{{ tr('Utskriftsformat') }}
                <select v-model="compact">
                  <option :value="false">{{ tr('Detaljert utskrift') }}</option>
                  <option :value="true">{{ tr('Kort utskrift · én side') }}</option>
                </select>
              </label>
              <small>{{
                compact
                  ? tr('Én side med rapporteringstall, skjerming og årssluttverdier.')
                  : tr(
                      'Inkluderer også kjøp, eventuelle salg, utbetalinger og midlertidige verdier for året.',
                    )
              }}</small>
              <button class="primary" @click="print"><Printer />{{ tr('Skriv ut / PDF') }}</button>
            </div>
          </Dialog>
        </Teleport>
        <div class="between wrap report-name">
          <div class="printonly">
            <span class="eyebrow">Accenture plc · ACN</span>
            <h2>{{ tr('Irland · IE00B4BNMY34') }}</h2>
          </div>
          <details class="report-intro">
            <summary>{{ tr('Hvor fører jeg tallene i skattemeldingen?') }}</summary>
            <p class="note">
              {{
                tr(
                  'Gå til «Finans» i skattemeldingen. Finn Accenture og velg «Åpne og endre». Mangler aksjen, legg til «Utenlandske aksjer».',
                )
              }}
              <Disclaimer />
            </p>
          </details>
        </div>
        <p class="printonly">
          ACN Skatt {{ version }} · Data {{ date(lastChecked) }} {{ tr('· Inntektsåret') }} {{ r.y }}
          {{ tr('· Beregnet') }} {{ date(today) }} ·
          {{ r.complete ? tr('Kontrollgrunnlag') : tr('Ufullstendig grunnlag') }}
          <b v-if="temporaryReport"> {{ tr('· Midlertidige verdier eller V2A-valg er i bruk.') }}</b>
          <b v-if="closeMode"> · {{ tr('Sluttkurs · ESPP') }}</b>
          <b v-if="paymentMode">
            · {{ tr('Utbetalingsdato styrer skatteår og norsk sats for utbytte.') }}</b
          >
          <b v-if="inventory.issues.some((i) => i.t.day.slice(0, 4) <= String(r!.y))">
            {{ tr('· Kontroller bankbeholdningen.') }}</b
          >
        </p>
      </template>
      <div v-if="page !== 'div' && !r.complete" class="notice stack tight">
        <strong
          ><TriangleAlert />
          {{ r.y === nowYear ? tr('Foreløpig beregning') : tr('Kontroller grunnlaget') }}</strong
        >
        <span v-if="r.y === nowYear">{{
          tr('Året er ikke avsluttet. Endelig skjermingsrente kommer normalt i januar året etter.')
        }}</span>
        <span v-if="r.legacy">{{
          tr(
            'Beholdning fra før omorganiseringen i 2009. Kontroller aksjebytte og overgangsverdier manuelt.',
          )
        }}</span>
        <span v-if="r.possibleGap"
          >{{
            tr(
              'Færre utbytter enn forventet i år eller et tidligere år. Tallene kan være feil. Kontroller historikken før du bruker dem.',
            )
          }}
          <button class="link" @click="go('data')">{{ tr('Kontroller satser') }}</button></span
        >
        <MissingValue v-if="r.gaps.length === 1 && r.y !== nowYear" :gap="r.gaps[0]" />
        <template v-else-if="r.gaps.length">
          <span>{{ tr('Manglende tall vises med strek. Legg inn midlertidige verdier ved behov.') }}</span>
          <div class="flex wrap">
            <button v-for="g in r.gaps" :key="g.kind + g.key" @click="patch(g.kind, g.key)" class="small">
              {{ labels[g.kind] }} · {{ date(g.key) }} <ArrowUpRight />
            </button>
          </div>
        </template>
      </div>
      <div class="card report-main" v-if="page === 'report'">
        <div class="between">
          <h2>{{ tr('Fyll inn disse tallene') }} · {{ r.y }}</h2>
          <div class="segment" role="group" :aria-label="tr('Valuta for formue og skattepliktig utbytte')">
            <button :aria-pressed="!usd" :class="{ active: !usd }" @click="usd = false">NOK</button>
            <button :aria-pressed="usd" :class="{ active: usd }" @click="usd = true">USD</button>
          </div>
        </div>
        <p class="note">
          {{
            tr(
              'Sjekk det som er forhåndsutfylt. Resten av feltene, inkludert kontonummer, kan normalt stå tomme.',
            )
          }}
        </p>
        <dl class="account-fields">
          <div>
            <dt>{{ tr('Land') }}</dt>
            <dd>{{ tr('Irland') }}</dd>
          </div>
          <div>
            <dt>{{ tr('Kontofører/bank') }}</dt>
            <dd>{{ banks.join(' · ') || tr('Se årsoppgaven') }}</dd>
          </div>
          <div>
            <dt>{{ tr('Navn på aksjeselskap') }}</dt>
            <dd>Accenture PLC</dd>
          </div>
          <div>
            <dt>ISIN</dt>
            <dd>IE00B4BNMY34</dd>
          </div>
        </dl>
        <details>
          <summary>{{ tr('Hva betyr land, bank og ISIN?') }}</summary>
          <p>
            <b>{{ tr('Land') }}:</b> {{ tr('Selskapets hjemland, selv om aksjen handles i USA.') }}
          </p>
          <p>
            <b>{{ tr('Kontofører/bank') }}:</b>
            {{ tr('Bruk banken som oppbevarer aksjene dine, for eksempel UBS.') }}
          </p>
          <p>
            <b>ISIN:</b> {{ tr('Aksjens internasjonale ID. Bruk denne koden, ikke børssymbolet ACN.') }}
          </p>
        </details>
        <p v-if="banks.length > 1" class="notice">
          {{
            tr(
              'Tallene gjelder alle banker samlet. Sjekk det som er forhåndsutfylt mot årsoppgavene. Fordel på riktig bank og før bare det som mangler. Ikke kopier totalen til hver bank.',
            )
          }}
        </p>
        <div
          class="reportrow"
          v-for="{ name, value: v, description, dollars, estimate } in fields"
          :key="name"
        >
          <div>
            {{ name }}<small>{{ description }}</small>
          </div>
          <strong
            >{{ estimate ? '≈ ' : ''
            }}{{ typeof v === 'number' ? fmt(v, 0) : dollars && v ? fmt(v, 0) + ' USD' : kr(v) }}</strong
          >
          <button
            class="icon"
            :aria-label="tr('Kopier ') + name"
            :disabled="v === null"
            @click="v !== null && copy(v.toFixed(0), name)"
          >
            <Copy />
          </button>
        </div>
        <p v-if="sold.length" class="note">
          {{
            tr(
              'Se «Realisasjoner» nedenfor for hvert salg. De eldste aksjene regnes normalt som solgt først. Skjerming kan redusere gevinst, men ikke øke tap.',
            )
          }}
        </p>
        <div class="flex wrap gap-top">
          <Calculation
            :year="r"
            :metrics="
              sold.length
                ? ['applied', 'gross', 'net', 'n', 'value', 'gain', 'loss', 'used', 'offset']
                : ['applied', 'gross', 'net', 'n', 'value']
            "
          />
          <a target="_blank" rel="noreferrer" href="https://www.skatteetaten.no/person/skatt/skattemelding/"
            >{{ tr('Til Skatteetaten') }} <ArrowUpRight
          /></a>
        </div>
      </div>
      <Dividends v-if="page === 'div'" />
      <div v-if="page === 'shield'" class="card sumdiv">
        <div>
          <span class="eyebrow">{{ tr('Tilgjengelig skjerming i') }} {{ r.y }}</span>
          <strong>{{ kr(available) }}</strong>
          <Calculation :year="r" :metrics="['available', 'opening', 'earned']" />
        </div>
        <p>
          {{
            tr(
              'Dette er ubrukt skjerming fra tidligere år pluss årets nye skjerming, før fradrag for utbytte og gevinst.',
            )
          }}
        </p>
      </div>
      <div class="report-sums" :class="page === 'shield' ? 'grid2' : 'stack'">
        <div class="card report-main" v-if="page === 'report'">
          <div class="between wrap">
            <h2>{{ tr('Grunnlag ved årsslutt') }} <Help name="fx" /></h2>
            <Calculation :year="r" :metrics="['value', 'cost', 'n']" />
          </div>
          <div class="line">
            <span>{{ tr('Sluttkurs') }} {{ date(data.end[r.y]?.date) }}</span
            ><strong>{{ money(r.close) }}</strong>
          </div>
          <div class="line">
            <span>USD/NOK {{ date(r.fx?.date) }}</span
            ><strong>{{ fmt(r.fx?.rate, 4) }}</strong>
          </div>
          <div class="line">
            <span>{{ tr('Skjermingsrente') }}</span><strong>{{
              r.rate == null ? '–' : fmt(r.rate, 2) + ' %'
            }}</strong>
          </div>
          <div class="line">
            <span>{{ tr('Inngangsverdi i behold') }}</span><strong>{{ kr(r.cost, 2) }}</strong>
          </div>
          <template v-for="[bank, n] of r.banks" :key="bank"
            ><div v-if="n" class="line bank-total">
              <span>{{ bank }}</span><strong>{{ n }} {{ tr('aksjer') }}</strong>
            </div></template
          >
          <button @click="go('shield')" class="link gap-top">
            {{ tr('Se skjerming per kjøp') }} <ArrowRight />
          </button>
        </div>
        <div class="card payouts" v-if="page !== 'shield'">
          <div class="between wrap">
            <h2>
              {{ page === 'div' ? tr('Utbetalinger i') : tr('Utbytte for inntektsåret') }} {{ r.y }}
              <Help name="payout" />
            </h2>
            <YearPicker
              v-if="page === 'div'"
              v-model="dividendYear"
              :years="reports.map((a) => a.y)"
              :label="tr('Utbetalingsår')"
            />
          </div>
          <div class="scroll gap-top" v-if="displayedPayouts.length">
            <table>
              <thead>
                <tr>
                  <th>{{ tr('Ex-dato') }}</th>
                  <th>{{ tr('Utbetalingsdato') }}</th>
                  <th>{{ tr('Aksjer') }}</th>
                  <th>{{ tr('Per aksje') }}</th>
                  <th>{{ tr('Brutto USD') }}</th>
                  <th>USD/NOK</th>
                  <th>{{ tr('Brutto NOK') }}</th>
                  <th>{{ tr('Trekk USD¹') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="d in displayedPayouts" :key="d.ex">
                  <td>{{ date(d.ex) }}</td>
                  <td>{{ date(d.pay) }}</td>
                  <td>{{ d.n }}</td>
                  <td>{{ money(d.usd) }}</td>
                  <td>{{ fmt(d.dollars) }}</td>
                  <td>
                    {{ fmt(d.fx?.rate, 4)
                    }}<small v-if="d.fx && d.fx.date !== d.pay">{{ date(d.fx.date) }}</small>
                  </td>
                  <td>{{ fmt(d.gross) }}</td>
                  <td>
                    {{ fmt(deductionsByDay.get(d.pay)?.usd)
                    }}<small v-if="deductionsByDay.get(d.pay)?.temp">{{ tr('Kun i økten') }}</small>
                  </td>
                </tr>
              </tbody>
            </table>
            <div class="line">
              <span>{{ tr('Brutto utbytte') }}</span><strong>{{
                kr(page === 'div' ? r.receivedGross : r.gross, 2)
              }}</strong>
            </div>
            <small>{{
              tr('¹ Anslått kildeskatt ut fra utbetalende bank og V2A. Kontroller mot banken.')
            }}</small>
          </div>
          <p v-else>{{ tr('Ingen registrerte utbetalinger for denne beholdningen i') }} {{ r.y }}.</p>
        </div>
        <div class="card" v-if="page !== 'div'">
          <div class="between wrap">
            <h2>{{ tr('Skjermingsfradrag') }} <Help name="carry" /></h2>
            <Calculation
              :year="r"
              :metrics="[
                'applied',
                'opening',
                'earned',
                'available',
                'used',
                'offset',
                'expired',
                'closing',
              ]"
            />
          </div>
          <div class="line" v-for="[k, v] in shield" :key="k">
            <span>{{ k }}</span><strong>{{ kr(v, 2) }}</strong>
          </div>
        </div>
        <div v-if="page === 'shield'" class="card">
          <h2>{{ tr('Brukt og fremført skjerming') }}</h2>
          <small>{{ tr('Beløp i NOK, uten skjerming som falt bort ved salg.') }}</small>
          <Plot
            :points="values"
            :series="[tr('Til neste år'), tr('Anvendt skjerming')]"
            :suffix="tr('kr')"
            bars
          />
        </div>
      </div>
      <template v-if="page !== 'div'">
        <div v-if="page === 'shield'" class="calcbox">
          {{ tr('Årets skjerming per aksje = (inngangsverdi + ubrukt skjerming) ×') }}
          {{ r.rate == null ? tr('skjermingsrente') : fmt(r.rate, 2) + ' %'
          }}{{ tr('. Kun aksjer i behold ved utgangen av') }} {{ r.y }} {{ tr('gir ny skjerming.') }}
        </div>
        <div class="card" v-if="sold.length">
          <div class="between wrap">
            <h2>{{ tr('Realisasjoner') }} <Help name="fifo" /></h2>
            <Calculation :year="r" :metrics="['gain', 'loss', 'offset', 'expired']" />
          </div>
          <small>{{ tr('Beløp i NOK. En salgsordre kan omfatte flere kjøp.') }}</small>
          <div class="scroll gap-top">
            <table>
              <thead>
                <tr>
                  <th>{{ tr('Salgsdato') }}</th>
                  <th>{{ tr('Kjøpt') }}</th>
                  <th>{{ tr('Antall') }}</th>
                  <th>{{ tr('Netto salg') }}</th>
                  <th>{{ tr('Inngangsverdi') }}</th>
                  <th>{{ tr('Skjermet') }}</th>
                  <th>{{ tr('Gevinst') }}</th>
                  <th>{{ tr('Tap') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(l, i) in sold" :key="i">
                  <td>{{ date(l.sale?.day) }}</td>
                  <td>{{ date(l.buy.day) }}</td>
                  <td>{{ l.n }}</td>
                  <td>{{ fmt(l.proceeds) }}</td>
                  <td>{{ fmt(l.basis) }}</td>
                  <td>{{ fmt(l.offset) }}</td>
                  <td>{{ fmt(l.gain) }}</td>
                  <td>{{ fmt(l.loss) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="card" :class="{ printonly: page === 'report' }">
          <h2>{{ tr('Skjerming per transje') }}</h2>
          <small>{{
            tr(
              'Beløp i NOK for hele raden. Tidligere skjerming følger de aktuelle aksjene. Solgte aksjer står på egne rader.',
            )
          }}</small>
          <div class="scroll gap-top">
            <table>
              <thead>
                <tr>
                  <th>{{ tr('Kjøpt') }}</th>
                  <th>{{ tr('Antall') }}</th>
                  <th>{{ tr('Inngangsverdi') }}</th>
                  <th>{{ tr('Fra før') }}</th>
                  <th>{{ tr('Ny') }}</th>
                  <th>{{ tr('Brutto utbytte') }}</th>
                  <th>{{ tr('Brukt utb.') }}</th>
                  <th>{{ tr('Brukt salg') }}</th>
                  <th>{{ tr('Bortfalt') }}</th>
                  <th>{{ tr('Videre') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(l, i) in r.lines" :key="i">
                  <td>
                    <button class="link screen-date" @click="viewLot(l.buy.id)">
                      {{ date(l.buy.day) }}</button><span class="printonly">{{ date(l.buy.day) }}</span
                    ><small>{{
                      l.sale || l.priorSale
                        ? tr('Solgt ') + date((l.sale ?? l.priorSale)?.day)
                        : tr('Bank ved kjøp') + ' · ' + l.buy.bank
                    }}</small>
                  </td>
                  <td>{{ l.n }}</td>
                  <td>{{ fmt(l.basis) }}</td>
                  <td>{{ fmt(l.opening) }}</td>
                  <td>{{ fmt(l.earned) }}</td>
                  <td>{{ fmt(l.gross) }}</td>
                  <td>{{ fmt(l.used) }}</td>
                  <td>{{ fmt(l.offset) }}</td>
                  <td>{{ fmt(l.expired) }}</td>
                  <td>
                    <strong>{{ fmt(l.closing) }}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
      <div class="card" v-if="page === 'shield'">
        <h2>{{ tr('Historikk i kroner') }}</h2>
        <div class="scroll gap-top">
          <table>
            <thead>
              <tr>
                <th>{{ tr('År') }}</th>
                <th>{{ tr('Rente') }}</th>
                <th>{{ tr('Fra før') }}</th>
                <th>{{ tr('Ny') }}</th>
                <th>{{ tr('Brutto utbytte') }}</th>
                <th>{{ tr('Brukt utb.') }}</th>
                <th>{{ tr('Brukt salg') }}</th>
                <th>{{ tr('Bortfalt') }}</th>
                <th>{{ tr('Videre') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in reports.filter((a) => a.y <= selected).reverse()" :key="a.y">
                <td>
                  <button class="link" @click="selected = a.y">{{ a.y }}</button>
                </td>
                <td>{{ a.rate == null ? '–' : fmt(a.rate, 2) + ' %' }}</td>
                <td>{{ fmt(a.opening) }}</td>
                <td>{{ fmt(a.earned) }}</td>
                <td>{{ fmt(a.gross) }}</td>
                <td>{{ fmt(a.used) }}</td>
                <td>{{ fmt(a.offset) }}</td>
                <td>{{ fmt(a.expired) }}</td>
                <td>{{ fmt(a.closing) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="card" v-if="reportChanges.length">
        <h3>{{ tr('Midlertidige verdier i økten') }}</h3>
        <div v-for="c in reportChanges" :key="c.kind + c.key">
          {{ labels[c.kind] }} · {{ date(c.key) }} ·
          {{ fmt(c.value, 6, 0) }}
          <span v-if="c.div"
            >· {{ date(c.div.declared) }} / {{ date(c.div.ex) }} / {{ date(c.div.pay) }}</span
          >
        </div>
      </div>
      <small>{{
        tr(
          'Beløpene beregnes per aksje før avrunding. Kontroller tallene mot årsoppgavene dine. Denne oversikten er et beregningsgrunnlag.',
        )
      }}</small>
    </section>
  </template>
</template>
