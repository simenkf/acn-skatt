<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed } from 'vue'
import type Decimal from 'decimal.js'
import type { returnEstimate } from '../lib/engine'
import { type afterTax, lastKnownTaxYear } from '../lib/estimates'
import { book, reports, missingTaxInputs } from '../state'
import MissingValue from './MissingValue.vue'
import { date as displayDate, fmt, kr, nowYear } from '../lib/model'
import Performance from './Performance.vue'
import Help from './Help.vue'
const props = defineProps<{
  cash: NonNullable<ReturnType<typeof returnEstimate>>
  net: ReturnType<typeof afterTax>
  value: Decimal | null
  date: string
  shares: number
  hasSales: boolean
}>()
const prior = defineModel<boolean>('prior', { required: true })
const hasESPP = computed(() => props.cash.discount.n > 0)
const compare = computed(() => hasESPP.value && props.cash.withoutDiscount !== null)
const rate = computed(() => (props.net ? fmt(props.net.rate * 100, 2) + ' %' : ''))
const outcome = computed(() => {
  const n = props.net
  if (!n) return ''
  if (n.delta.toDecimalPlaces(2).gt(0)) return tr('Hvorfor blir avkastningen høyere etter skatt?')
  if (n.lossCount && n.gainCount) return tr('Noen aksjer har gevinst, andre har tap')
  if (n.lossCount) return tr('Et salg nå vil gi tapsfradrag')
  if (n.onGain.gt(0)) return tr('Skjermingen reduserer skattepliktig gevinst')
  if (props.shares && n.gain.gt(0)) return tr('Skatt ved salg av restbeholdningen')
  return tr('Slik påvirker skatt avkastningen')
})
function adjusted(v: Decimal) {
  const amount = v.toDecimalPlaces(2)
  return (amount.gt(0) ? '+ ' : '') + kr(amount.isZero() ? 0 : amount, 2)
}
const count = (n: number) => fmt(n, 0) + (n === 1 ? tr(' aksje') : tr(' aksjer'))
</script>
<template>
  <div class="card returns">
    <div class="between wrap">
      <h2>{{ tr('Anslått avkastning') }}</h2>
      <small>{{ tr('Hele perioden · i kroner') }}</small>
    </div>
    <div class="return-values" :class="{ compare }">
      <div v-if="compare">
        <span>{{ tr('Før skatt') }}</span><strong class="no-discount">{{ kr(cash.withoutDiscount) }}</strong
        ><small>{{ tr('Uten ESPP-rabatt') }}</small>
      </div>
      <div>
        <span>{{ tr('Før skatt') }}</span><strong class="with-discount">{{ kr(cash.profit) }}</strong
        ><small>{{ hasESPP ? tr('Med ESPP-rabatt') : tr('Inkludert utbytte') }}</small>
      </div>
      <div>
        <span>{{
          shares ? tr('Etter skatt ved salg nå') : prior ? tr('Etter skatt') : tr('Etter skatt på utbytte')
        }}</span><strong class="net-result">{{ kr(net?.result) }}</strong
        ><small>{{ hasESPP ? tr('Med ESPP-rabatt') : tr('Inkludert utbytte') }}</small>
      </div>
    </div>
    <MissingValue v-if="!net && missingTaxInputs.length === 1" :gap="missingTaxInputs[0]" />
    <p v-else-if="!net" class="notice">
      {{ tr('Vi mangler grunnlag for å beregne skatt. Kontroller tidligere skjerming og kurser.') }}
    </p>
    <p v-if="hasESPP && !compare" class="note">
      {{
        tr('Vi mangler markedspris for minst ett ESPP-kjøp og kan derfor ikke vise avkastning uten rabatt.')
      }}
    </p>
    <label v-if="hasSales" class="check"
      ><input type="checkbox" v-model="prior" />{{
        tr('Ta også med skatt og tapsfradrag fra tidligere salg')
      }}</label
    >
    <details v-if="net" class="explanation">
      <summary>{{ outcome }}</summary>
      <p v-if="compare && cash.withoutDiscount?.lt(0) && cash.profit.gt(0)">
        {{ tr('Uten ESPP-rabatten ville du gått') }} {{ kr(cash.withoutDiscount.abs()) }}
        {{ tr('i minus, inkludert utbytte. Rabatten på') }} {{ kr(cash.discount.total) }}
        {{ tr('gjør at du i stedet er') }} {{ kr(cash.profit) }} {{ tr('i pluss før skatt.') }}
      </p>
      <p v-if="net.lossCount">
        <template v-if="hasESPP"
          >{{ tr('For ESPP beregnes gevinst og tap fra markedsverdien ved kjøpet, før rabatt.') }}
        </template>
        {{ tr('Ved salg nå vil') }} {{ count(net.lossCount) }} {{ tr('gi et fradragsberettiget tap på') }}
        <b>{{ kr(net.loss) }}</b>{{ tr('. Det kan senke skatten din med') }}
        <b>{{ kr(net.lossRelief) }}</b>.
      </p>
      <p v-if="shares && net.gainCount">
        {{ count(net.gainCount) }} {{ tr('har en gevinst på') }} {{ kr(net.gainBefore) }}
        {{ tr('før skjerming.') }}
        <template v-if="net.onGain.gt(0)"
          >{{ tr('Du kan bruke') }} {{ kr(net.onGain) }}
          {{ tr('i skjerming på disse aksjene. Da gjenstår') }} {{ kr(net.gain) }}
          {{ tr('i skattepliktig gevinst.') }}</template
        >
        <template v-else-if="net.expired.gt(0)"
          >{{ tr('Disse aksjene har ingen skjerming igjen etter utbytte. Resten av skjermingen (')
          }}{{ kr(net.expired) }}{{ tr(') tilhører andre aksjer og faller bort ved salg.') }}</template
        >
        <template v-else>{{ tr('Hele gevinsten er skattepliktig.') }}</template>
      </p>
      <p v-else-if="shares && net.expired.gt(0)">
        {{ tr('Ingen av aksjene har gevinst å bruke resten av skjermingen på.') }} {{ kr(net.expired) }}
        {{ tr('i ubrukt skjerming faller bort ved salg.') }}
      </p>
      <p v-if="net.delta.toDecimalPlaces(2).gt(0)">
        <template v-if="prior && net.pastLossRelief.gt(0)"
          >{{ tr('Med tidligere tap blir samlet skattereduksjon') }} {{ kr(net.relief) }}.
        </template>
        {{ tr('Skatten på utbytte og gevinster er anslått til') }} {{ kr(net.taxes)
        }}{{ tr('. Dermed blir resultatet etter skatt') }} <b>{{ kr(net.delta) }} {{ tr('høyere') }}</b>
        {{ tr('enn før skatt.') }}
      </p>
      <p v-else-if="net.relief.gt(0)">
        {{ tr('Etter tapsfradrag er samlet skatt på utbytte og gevinster anslått til') }}
        {{ kr(net.delta.abs()) }}.
      </p>
      <p v-else>{{ tr('Samlet skatt på utbytte og gevinster er anslått til') }} {{ kr(net.taxes) }}.</p>
      <p class="note scope-note">
        <template v-if="shares"
          >{{
            tr('Anslaget forutsetter salg av hele beholdningen til siste kjente kurs uten nye gebyrer.')
          }} </template><template v-if="net.relief.gt(0)"
          >{{ tr('Vi regner med at du får brukt hele tapsfradraget.') }} </template
        ><template v-if="hasESPP">{{ tr('Skatt på lønnsfordelen ved ESPP er utelatt.') }}</template>
      </p>
    </details>
    <details class="return-details">
      <summary>{{ tr('Vis regnestykket') }}</summary>
      <section class="steps">
        <h3>{{ tr('Avkastning før skatt') }}</h3>
        <div class="line" v-if="shares">
          <span>{{ tr('Markedsverdi') }} {{ displayDate(date) }}</span
          ><strong>{{ kr(value, 2) }}</strong>
        </div>
        <div class="line" v-if="hasSales">
          <span>{{ tr('Tidligere salg etter gebyrer') }}</span><strong>{{
            adjusted(cash.received)
          }}</strong>
        </div>
        <div class="line">
          <span>{{ tr('Brutto utbytte') }}</span><strong>{{ adjusted(cash.dividends) }}</strong>
        </div>
        <template v-if="compare && cash.fullPrice && cash.discount.total">
          <div class="line">
            <span
              >{{ tr('Kjøpskostnad uten ESPP-rabatt') }}<small>{{ tr('Inkludert gebyrer') }}</small></span
            ><strong>{{ adjusted(cash.fullPrice.neg()) }}</strong>
          </div>
          <div class="line subtotal">
            <span>{{ tr('Før skatt uten rabatt') }}</span><strong>{{ kr(cash.withoutDiscount, 2) }}</strong>
          </div>
          <div class="line">
            <span
              >{{ tr('ESPP-rabatt')
              }}<small
                >{{
                  cash.estimates
                    ? '15 % for ' + cash.estimates + tr(' kjøp uten registrert pris.')
                    : tr('Beregnet fra dine registrerte priser.')
                }}
                {{ tr('Du betalte totalt') }} {{ kr(cash.paid, 2) }}.</small
              ></span
            ><strong>{{ adjusted(cash.discount.total) }}</strong>
          </div>
        </template>
        <div v-else class="line">
          <span>{{ tr('Det du betalte for aksjene med gebyrer') }}</span><strong>{{
            adjusted(cash.paid.neg())
          }}</strong>
        </div>
        <div class="line subtotal">
          <span>{{ tr('Før skatt') }}{{ hasESPP ? tr(' med rabatt') : '' }}</span
          ><strong>{{ kr(cash.profit, 2) }}</strong>
        </div>
      </section>
      <template v-if="net">
        <section v-if="shares" class="steps sale-model">
          <h3>{{ tr('Gevinst og tap ved salg nå') }} <Help name="fifo" /></h3>
          <p class="note">
            {{
              tr(
                'Vi regner på hver aksje for seg. Utbyttet inngår i avkastningen over og holdes utenfor salgsresultatet.',
              )
            }}
          </p>
          <div class="line">
            <span
              >{{ tr('Gevinst før skjerming')
              }}<small v-if="net.gainCount">{{ count(net.gainCount) }} {{ tr('med gevinst') }}</small></span
            ><strong>{{ kr(net.gainBefore, 2) }}</strong>
          </div>
          <div class="line">
            <span>{{ tr('Skjerming brukt på gevinst') }}</span><strong>{{
              adjusted(net.onGain.neg())
            }}</strong>
          </div>
          <div class="line subtotal">
            <span>{{ tr('Skattepliktig gevinst') }}</span><strong>{{ kr(net.gain, 2) }}</strong>
          </div>
          <div class="line subtotal">
            <span
              >{{ tr('Fradragsberettiget tap')
              }}<small v-if="net.lossCount">{{ count(net.lossCount) }} {{ tr('med tap') }}</small></span
            ><strong>{{ kr(net.loss, 2) }}</strong>
          </div>
          <div class="allowance">
            <h4>{{ tr('Skjerming på aksjene du fortsatt eier') }} <Help name="carry" /></h4>
            <div class="line">
              <span>{{ tr('Ubrukt ved inngangen til') }} {{ nowYear }}</span
              ><strong>{{ kr(net.opening, 2) }}</strong>
            </div>
            <div class="line">
              <span>{{ tr('Brukt på årets utbytte') }}</span><strong>{{
                adjusted(net.onDividend.neg())
              }}</strong>
            </div>
            <div class="line">
              <span>{{ tr('Brukt på gevinst ved salg nå') }}</span><strong>{{
                adjusted(net.onGain.neg())
              }}</strong>
            </div>
            <div class="line subtotal">
              <span>{{ tr('Faller bort ved salg') }}</span><strong>{{ kr(net.expired, 2) }}</strong>
            </div>
            <small>{{
              tr(
                'Skjerming kan redusere gevinst på samme aksje. Den kan ikke øke et tap eller overføres til andre aksjer. Du får ingen ny skjerming i år på aksjer du selger nå.',
              )
            }}</small>
          </div>
        </section>
        <section class="steps tax-effect">
          <h3>{{ tr('Fra før til etter skatt') }}</h3>
          <div class="line">
            <span>{{ tr('Avkastning før skatt') }}{{ hasESPP ? tr(' med rabatt') : '' }}</span
            ><strong>{{ kr(cash.profit, 2) }}</strong>
          </div>
          <div class="line">
            <span>{{ tr('Irsk kildeskatt på utbytte') }} <Help name="tax" /></span
            ><strong>{{ adjusted(net.withheld.neg()) }}</strong>
          </div>
          <div class="line">
            <span>{{ tr('Norsk skatt på utbytte etter skjerming') }}</span><strong>{{
              adjusted(net.dividends.neg())
            }}</strong>
          </div>
          <div class="line" v-if="shares">
            <span
              >{{ tr('Skatt på gevinst ved salg nå')
              }}<small>{{ rate }} {{ tr('av') }} {{ kr(net.gain, 2) }}</small></span
            ><strong>{{ adjusted(net.gainTax.neg()) }}</strong>
          </div>
          <div class="line" v-if="shares">
            <span
              >{{ tr('Lavere skatt på grunn av tap')
              }}<small>{{ rate }} {{ tr('av') }} {{ kr(net.loss, 2) }}</small></span
            ><strong :class="{ relief: net.lossRelief.gt(0) }">{{ adjusted(net.lossRelief) }}</strong>
          </div>
          <template v-if="hasSales && prior">
            <div class="line">
              <span>{{ tr('Skatt på tidligere gevinster') }}</span><strong>{{
                adjusted(net.pastGainTax.neg())
              }}</strong>
            </div>
            <div class="line">
              <span>{{ tr('Lavere skatt fra tidligere tap') }}</span><strong>{{
                adjusted(net.pastLossRelief)
              }}</strong>
            </div>
          </template>
          <div class="line subtotal final-result">
            <span>{{ tr('Avkastning etter skatt') }}{{ hasESPP ? tr(' med rabatt') : '' }}</span
            ><strong>{{ kr(net.result, 2) }}</strong>
          </div>
          <p class="note">
            {{ tr('Netto utbytte er') }} {{ kr(cash.dividends.minus(net.withheld).minus(net.dividends), 2)
            }}{{ tr('. Vi legger til grunn ordinære norske satser og utelater eventuelt kreditfradrag.') }}
            <template v-if="nowYear > lastKnownTaxYear"
              >{{ tr('Etter') }} {{ lastKnownTaxYear }}
              {{ tr('videreføres siste kjente sats.') }} </template
            ><template v-if="reports.some((r) => r.y === 2022)"
              >{{
                tr(
                  'For 2022 fordeles skattepliktig utbytte forholdsmessig mellom satsperiodene per transje.',
                )
              }} </template
            >{{ tr('Vi avrunder bare ved visning. Anslagene påvirker ikke skattemeldingen.') }}
          </p>
        </section>
      </template>
      <p class="note" v-if="book.trades.some((t) => t.kind === 'rsu')">
        {{ tr('RSU er regnet som aksjer mottatt uten kontantutlegg. Lønnsskatt inngår ikke.') }}
      </p>
    </details>
    <Performance :cash="cash" :value="value" />
  </div>
</template>
