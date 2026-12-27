<script setup lang="ts">
import Disclaimer from './Disclaimer.vue'
import Calculation from './Calculation.vue'
import { tr } from '../lib/i18n'
import { lastChecked } from '../lib/freshness'
import { computed, ref } from 'vue'
import { Copy, ArrowRight, Printer, ArrowUpRight, TriangleAlert } from '@lucide/vue'
import {
  viewLot,
  deductions,
  changes,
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
import { total } from '../lib/engine'
import Help from './Help.vue'
import Plot from './Plot.vue'
import Tax from './Tax.vue'
import YearPicker from './YearPicker.vue'
import Dividends from './Dividends.vue'
const dividendYear = ref(selected.value)
const r = computed(() =>
  page.value === 'div'
    ? (reports.value.find((a) => a.y === dividendYear.value) ?? report.value)
    : report.value,
)
const deductionsByDay = computed(() => new Map(deductions.value.map((d) => [d.p.pay, d])))
const sold = computed(() => r.value!.lines.filter((l) => l.sale))
const fields = computed(() => {
  const a = r.value!
  const rows = [
    [tr('Antall aksjer'), a.n, tr('Hele beholdningen i alle ordinære depoter')],
    [tr('Formuesverdi'), a.value, tr('Markedsverdi før eventuell verdsettingsrabatt')],
    [tr('Brutto utbytte'), a.gross, tr('Før kildeskatt og skjerming')],
    [tr('Skjerming brukt på utbytte'), a.used, tr('Bare fradraget som faktisk reduserer utbytte')],
    [tr('Utbytte etter skjerming'), a.net, tr('Kontrollsum hvis skjerming oppgis separat')],
  ] as const
  return [
    ...rows,
    ...(sold.value.length
      ? ([
          [tr('Gevinst etter skjerming'), a.gain, tr('Sum positive gevinster etter fradrag')],
          [tr('Tap'), a.loss, tr('Sum tap oppgitt som positivt beløp')],
          [tr('Skjerming brukt på gevinst'), a.offset, tr('Allerede trukket fra gevinsten ovenfor')],
        ] as const)
      : []),
  ]
})
const shield = computed(() => {
  const a = r.value!
  return [
    [tr('Fremført fra tidligere år'), a.opening],
    [tr('Årets nye skjerming'), a.earned],
    [tr('Tilgjengelig totalt'), total([a.opening, a.earned])],
    [tr('Brukt på utbytte'), a.used],
    [tr('Brukt på gevinst'), a.offset],
    [tr('Bortfalt ved salg'), a.expired],
    [tr('Til neste år'), a.closing],
  ] as const
})
const values = computed(() =>
  reports.value
    .filter((a) => a.y <= selected.value && a.closing !== null)
    .map((a) => ({ label: String(a.y), v: +a.closing! })),
)
const version = __VERSION__
const compact = ref(false)
// The year-end value uses the exchange rate on 1 January of the following year.
const reportChanges = computed(() => {
  const y = r.value?.y
  if (!y) return []
  return changes.value.filter(
    (c) => +c.key.slice(0, 4) <= y || (c.kind === 'fx' && c.key === y + 1 + '-01-01'),
  )
})
const temporaryReport = computed(
  () =>
    reportChanges.value.length > 0 || r.value?.payouts.some((p) => deductionsByDay.value.get(p.pay)?.temp),
)
const print = () => window.print()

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
        <div class="between wrap report-name">
          <div>
            <span class="eyebrow">Accenture plc · ACN</span>
            <h2>{{ tr('Irland · IE00B4BNMY34') }}</h2>
          </div>
          <div class="flex wrap print-choice">
            <select :aria-label="tr('Utskriftsformat')" class="fit" v-model="compact">
              <option :value="false">{{ tr('Detaljert utskrift') }}</option>
              <option :value="true">{{ tr('Kort utskrift · én side') }}</option>
            </select>
            <button @click="print"><Printer />{{ tr('Skriv ut / PDF') }}</button>
          </div>
          <small class="print-choice print-hint">{{
            compact
              ? tr('Én side med rapporteringstall, skjerming og årssluttverdier.')
              : tr('Inkluderer også kjøp, eventuelle salg, utbetalinger og midlertidige verdier for året.')
          }}</small>
        </div>
        <p class="printonly">
          ACN Skatt {{ version }} · Data {{ date(lastChecked) }} {{ tr('· Inntektsåret') }} {{ r.y }}
          {{ tr('· Beregnet') }} {{ date(today) }} ·
          {{ r.complete ? tr('Kontrollgrunnlag') : tr('Ufullstendig grunnlag') }}
          <b v-if="temporaryReport"> {{ tr('· Midlertidige verdier eller V2A-valg er i bruk.') }}</b>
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
        <span v-if="r.gaps.length">{{
          tr('Manglende tall vises med strek. Legg inn midlertidige verdier ved behov.')
        }}</span>
        <div class="flex wrap" v-if="r.gaps.length">
          <button v-for="g in r.gaps" :key="g.kind + g.key" @click="patch(g.kind, g.key)" class="small">
            {{ labels[g.kind] }} · {{ date(g.key) }} <ArrowUpRight />
          </button>
        </div>
      </div>
      <div class="card report-main" v-if="page === 'report'">
        <div class="between wrap">
          <h2>{{ tr('Tall til skattemeldingen') }}</h2>
          <span class="tag">{{ r.y }} {{ tr('· Hele kroner') }}</span>
        </div>
        <p class="note">
          {{
            tr(
              'Finn Accenture under Finans og aksjer. Kontroller forhåndsutfylte beløp fra norske banker før du legger inn eller retter noe. Tallene her gjelder samlet beholdning.',
            )
          }}
          <Disclaimer />
        </p>
        <div class="reportrow" v-for="[name, v, desc] in fields" :key="name">
          <div>
            {{ name }}<small>{{ desc }}</small>
          </div>
          <strong>{{ typeof v === 'number' ? fmt(v, 0) : kr(v) }}</strong>
          <button
            class="icon"
            :aria-label="tr('Kopier ') + name"
            :disabled="v === null"
            @click="copy(Number(v).toFixed(0), name)"
          >
            <Copy />
          </button>
        </div>
        <div class="calcbox gap-top">
          {{
            tr(
              'Hvis skjemaet spør etter brutto utbytte og skjerming hver for seg, bruker du begge feltene. Unngå å trekke fra skjerming to ganger. Beløpene er i NOK før oppjustering.',
            )
          }}
        </div>
        <details class="gap-top">
          <summary>{{ tr('Hvordan bruker jeg tallene?') }}</summary>
          <p>
            {{
              tr(
                'Finn «Finans» i skattemeldingen og søk etter aksjer. Åpne en eksisterende oppføring for Accenture, eller legg til aksjen hvis den mangler. Bruk selskapets hjemland Irland, selv om den handles i USA. Kontroller ISIN og aksjeklasse.',
              )
            }}
          </p>
          <p>
            {{
              tr(
                'Sammenlign med det bankene har rapportert. Oppgi bare det som mangler, slik at summen blir riktig. Er det flere banker, må gevinst og skjerming fortsatt avstemmes samlet. Oppgir du beløp i kroner, velger du NOK.',
              )
            }}
          </p>
          <p>
            {{
              tr(
                'Følg felttekstene for det aktuelle inntektsåret. Bruk formue før rabatt og gevinst etter skjerming der dette etterspørres. Fremført skjerming beholdes i beregningsgrunnlaget ditt til senere år. Kontroller eventuelt trukket kildeskatt særskilt.',
              )
            }}
          </p>
        </details>
        <div class="flex wrap gap-top">
          <Calculation
            :year="r"
            :metrics="
              sold.length
                ? ['used', 'gross', 'net', 'n', 'value', 'gain', 'loss', 'offset']
                : ['used', 'gross', 'net', 'n', 'value']
            "
          />
          <button class="link" @click="go('tax')">{{ tr('Vurder kildeskatt') }} <ArrowRight /></button
          ><a
            target="_blank"
            rel="noreferrer"
            href="https://www.skatteetaten.no/person/skatt/skattemelding/"
            >{{ tr('Til Skatteetaten') }} <ArrowUpRight
          /></a>
        </div>
      </div>
      <template v-if="page !== 'div'">
        <div class="grid2 report-sums">
          <div class="card">
            <div class="between wrap">
              <h2>{{ tr('Skjermingsfradrag') }} <Help name="carry" /></h2>
              <Calculation
                :year="r"
                :metrics="['used', 'opening', 'earned', 'available', 'offset', 'expired', 'closing']"
              />
            </div>
            <div class="line" v-for="[k, v] in shield" :key="k">
              <span>{{ k }}</span><strong>{{ kr(v, 2) }}</strong>
            </div>
          </div>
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
          <div v-else class="card">
            <h2>{{ tr('Fremført over tid') }}</h2>
            <small>{{ tr('Ubrukt skjerming i NOK ved årsslutt') }}</small><Plot
              :points="values"
              :suffix="tr('kr')"
              bars
            />
          </div>
        </div>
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
                      l.sale ? tr('Solgt ') + date(l.sale.day) : tr('Bank ved kjøp') + ' · ' + l.buy.bank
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
      <Dividends v-if="page === 'div'" />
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
      <div class="card" v-if="page !== 'shield'">
        <div class="between wrap">
          <h2>{{ tr('Utbetalinger i') }} {{ r.y }} <Help name="payout" /></h2>
          <YearPicker
            v-if="page === 'div'"
            v-model="dividendYear"
            :years="reports.map((a) => a.y)"
            :label="tr('Utbetalingsår')"
          />
        </div>
        <div class="scroll gap-top" v-if="r.payouts.length">
          <table>
            <thead>
              <tr>
                <th>{{ tr('Ex-dato') }}</th>
                <th>{{ tr('Utbetalt') }}</th>
                <th>{{ tr('Aksjer') }}</th>
                <th>{{ tr('Per aksje') }}</th>
                <th>{{ tr('Brutto USD') }}</th>
                <th>USD/NOK</th>
                <th>{{ tr('Brutto NOK') }}</th>
                <th>{{ tr('Trekk USD¹') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in r.payouts" :key="d.ex">
                <td>{{ date(d.ex) }}</td>
                <td>{{ date(d.pay) }}</td>
                <td>{{ d.n }}</td>
                <td>{{ money(d.usd) }}</td>
                <td>{{ fmt(d.dollars) }}</td>
                <td>
                  {{ fmt(d.fx?.rate, 4) }}<small v-if="d.fx?.date !== d.pay">{{ date(d.fx?.date) }}</small>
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
            <span>{{ tr('Brutto utbytte') }}</span><strong>{{ kr(r.gross, 2) }}</strong>
          </div>
          <small>{{
            tr('¹ Anslått kildeskatt ut fra utbetalende bank og V2A. Kontroller mot banken.')
          }}</small>
        </div>
        <p v-else>{{ tr('Ingen registrerte utbetalinger for denne beholdningen i') }} {{ r.y }}.</p>
      </div>
      <div class="card" v-if="reportChanges.length">
        <h3>{{ tr('Midlertidige verdier i økten') }}</h3>
        <div v-for="c in reportChanges" :key="c.kind + c.key">
          {{ c.compare ? tr('Sluttkurs · ESPP') : labels[c.kind] }} · {{ date(c.key) }} ·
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
