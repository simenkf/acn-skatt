<script setup lang="ts">
import { tr } from '../lib/i18n'
import { ref, computed, watch } from 'vue'
import { Trash2, ChevronDown } from '@lucide/vue'
import Allocation from './Allocation.vue'
import { type Choice, bankHistory } from '../lib/inventory'
import {
  daySuggestion,
  bankOptions,
  customBankName,
  book,
  data,
  editing,
  kind,
  close,
  error,
  issue,
  setTrades,
} from '../state'
import Dialog from './Dialog.vue'
import Help from './Help.vue'
import {
  amount,
  date,
  exchange,
  sorted,
  fmt,
  esppPrice,
  isBuyKind,
  key,
  kr,
  market,
  money,
  quantity,
  rounds,
  today,
  types,
  type Trade,
  type Kind,
} from '../lib/model'
const old = editing.value
const choice = ref<Kind>(kind.value)
const day = ref(old?.day ?? (daySuggestion.value || (choice.value === 'espp' ? rounds[0] : today)))
const custom = ref(!!old && !rounds.includes(day.value))
const bank = ref(old?.bank ?? 'UBS'),
  customBank = ref(''),
  to = ref(old?.to ?? 'Nordnet')
const qty = ref(old?.qty?.toString() ?? ''),
  price = ref(old?.price?.toString() ?? ''),
  fee = ref(old?.fee?.toString() ?? '')
const fx = ref(old?.fx?.toString() ?? ''),
  override = ref(old?.basis?.toString() ?? ''),
  note = ref(old?.note ?? '')
const isBuy = computed(() => isBuyKind(choice.value))
const espp = computed(() => choice.value === 'espp')
const marketPrice = computed(() => market(data.value.espp[day.value]))
const rate = computed(() => (day.value ? exchange(data.value, day.value) : null))
const effective = computed(() => amount(fx.value) ?? rate.value?.rate)
const unit = computed(() => (espp.value ? marketPrice.value : amount(price.value)))
const n = computed(() => quantity(qty.value) ?? 0)
const preview = computed(() => {
  if (isBuy.value && amount(override.value)) return amount(override.value)! * n.value
  if (!effective.value || !unit.value || !n.value) return null
  return (unit.value * n.value + (isBuy.value ? 1 : -1) * (amount(fee.value) ?? 0)) * effective.value
})
const picks = ref<Choice[] | undefined>(old?.picks)
const before = computed(() => {
  const list = book.value.trades
  const index = old ? list.findIndex((t) => t.id === old.id) : list.length
  return sorted(
    list.filter((t, i) => t.id !== old?.id && (t.day < day.value || (t.day === day.value && i < index))),
  )
})
const held = computed(
  () => bankHistory(before.value).balances.get(bank.value || customBankName(customBank.value)) ?? 0,
)
const warnings = computed(() => {
  const w = []
  const cost = amount(price.value),
    fees = amount(fee.value),
    custom = amount(fx.value)
  if (!isBuy.value && n.value > held.value)
    w.push(tr('Antallet overstiger beholdningen i valgt bank. Kontroller bank og eventuelle flyttinger.'))
  if (cost && n.value > 1 && cost > data.value.latest.close * 3)
    w.push(tr('Er dette totalbeløpet? Oppgi pris per aksje.'))
  if (fees && cost && n.value > 0 && fees > cost * n.value * 0.1)
    w.push(tr('Kurtasjen er over 10 % av handelen. Kontroller beløpet.'))
  if (custom && (custom < (rate.value?.rate ?? 10) * 0.6 || custom > (rate.value?.rate ?? 10) * 1.5))
    w.push(tr('Uvanlig valutakurs. Oppgi kroner per dollar.'))
  if (n.value > 10000) w.push(tr('Uvanlig høyt antall aksjer. Kontroller antallet.'))
  return w
})
watch(choice, () => {
  picks.value = undefined
  price.value = ''
  override.value = ''
  fee.value = ''
  fx.value = ''
  if (espp.value && (!rounds.includes(day.value) || custom.value)) {
    day.value = rounds[0]
    custom.value = false
  }
})
function choose(e: Event) {
  const d = (e.target as HTMLSelectElement).value
  if (!d) {
    custom.value = true
    day.value = today
    choice.value = 'buy'
  } else day.value = d
}
function submit() {
  try {
    const t: Trade = {
      id: old?.id ?? key(),
      day: day.value,
      kind: choice.value,
      bank: bank.value || customBankName(customBank.value),
      qty: n.value,
      note: note.value.trim() || undefined,
    }
    if (!t.bank) throw Error(tr('Skriv navnet på banken.'))
    if (!Number.isInteger(t.qty) || t.qty < 1)
      throw Error(tr('Oppgi antall hele aksjer med bare sifre, for eksempel 1000.'))
    if (!day.value || day.value > today || day.value < '2002-01-01')
      throw Error(tr('Velg en gyldig dato fra 2002 til i dag.'))
    if (choice.value === 'move') t.to = customBankName(to.value)
    else {
      if (choice.value !== 'rsu') t.price = amount(price.value)
      t.fee = amount(fee.value)
      t.fx = amount(fx.value)
      if (isBuy.value) t.basis = amount(override.value)
      for (const v of [t.price, t.fx, t.basis])
        if (v !== undefined && (!Number.isFinite(v) || v <= 0))
          throw Error(tr('Pris, inngangsverdi og valutakurs må være positive tall.'))
      if (t.fee !== undefined && !Number.isFinite(t.fee)) throw Error(tr('Kontroller kostnadene.'))
    }
    if (t.kind === 'sale' && picks.value) t.picks = picks.value
    const list = book.value.trades
    setTrades(
      old ? list.map((i) => (i.id === old.id ? t : i)) : [...list, t],
      old ? tr('Endringen er registrert.') : types[t.kind] + tr(' er registrert.'),
    )
  } catch (e) {
    issue(e)
  }
}
function remove() {
  if (
    !old ||
    !confirm(
      tr('Slette ') + types[old.kind] + tr(' på ') + old.qty + tr(' aksjer fra ') + date(old.day) + '?',
    )
  )
    return
  try {
    setTrades(
      book.value.trades.filter((t) => t.id !== old.id),
      tr('Transaksjonen ble slettet.'),
    )
  } catch (e) {
    issue(e)
  }
}
</script>
<template>
  <Dialog
    :title="
      old
        ? tr('Rediger transaksjon')
        : choice === 'sale'
          ? tr('Registrer salg')
          : choice === 'move'
            ? tr('Flytt aksjer')
            : tr('Legg til kjøp')
    "
    @dismiss="close"
  >
    <form @submit.prevent="submit" class="stack">
      <label
        >{{ tr('Type transaksjon')
        }}<select v-model="choice">
          <option v-for="(label, k) in types" :key="k" :value="k">{{ label }}</option>
        </select></label
      >
      <div class="form-grid">
        <label v-if="espp && !custom"
          >{{ tr('Kjøpsdato')
          }}<select :value="day" @change="choose">
            <option value="">{{ tr('Egendefinert dato …') }}</option>
            <option v-for="d in rounds" :key="d" :value="d">
              {{ date(d)
              }}{{
                book.trades.some((t) => t.day === d && t.kind === 'espp' && t.id !== old?.id)
                  ? tr(' · registrert')
                  : ''
              }}
            </option>
          </select></label
        >
        <label v-else
          >{{ choice === 'sale' ? tr('Salgsdato') : choice === 'rsu' ? tr('Mottatt dato') : tr('Dato')
          }}<input type="date" v-model="day" min="2002-01-01" :max="today" required
        /></label>
        <label
          >{{ tr('Antall aksjer')
          }}<input v-model="qty" autofocus inputmode="numeric" :placeholder="tr('Hele aksjer')" required
        /></label>
        <label :class="{ span: espp && bank }"
          >Bank<select v-model="bank">
            <option v-for="b in bankOptions" :key="b">{{ b }}</option>
            <option value="">{{ tr('Annen bank …') }}</option>
          </select></label
        >
        <label v-if="!bank"
          >{{ tr('Navn på bank') }}<input v-model="customBank" required maxlength="60"
        /></label>
        <label v-if="choice === 'move'"
          >{{ tr('Til bank') }}<input v-model="to" list="banks" required maxlength="60"
        /></label>
        <label v-else-if="!espp && choice !== 'rsu'"
          >{{ choice === 'sale' ? tr('Salgspris') : tr('Kjøpspris') }} {{ tr('per aksje · USD')
          }}<input v-model="price" placeholder="0,00" inputmode="decimal" required
        /></label>
        <label v-if="!espp && choice !== 'move' && choice !== 'rsu'"
          >{{ tr('Kurtasje totalt · USD') }}<input inputmode="decimal" v-model="fee" placeholder="0,00"
        /></label>
      </div>
      <datalist id="banks">
        <option v-for="b in bankOptions" :key="b">{{ b }}</option>
      </datalist>
      <p v-if="choice === 'sale' || choice === 'move'" class="note">
        {{ held }} {{ tr('aksjer i valgt bank før handelen') }}
      </p>
      <p class="notice" v-for="warning in warnings" :key="warning">{{ warning }}</p>
      <Allocation
        v-if="choice === 'sale'"
        v-model="picks"
        :before="before"
        :qty="n"
        :unit="preview && n ? preview / n : undefined"
      />
      <p v-if="choice === 'move'" class="note">
        {{
          tr(
            'Bare mellom dine egne direkte eide depoter. Flyttingen endrer bankfordelingen og beholder kjøpshistorikken.',
          )
        }}
      </p>
      <template v-else>
        <p v-if="choice === 'rsu'" class="note">
          {{
            tr(
              'Før mottatte aksjer på ervervsdatoen. Kontroller verdi og eventuelle salg for skattetrekk mot oppgaven.',
            )
          }}
          <Help name="scope" />
        </p>
        <p v-if="choice === 'reinvest'" class="note">
          {{ tr('Før dette som et eget kjøp til faktisk kjøpspris. Utbyttet beregnes separat.') }}
        </p>
        <p v-if="choice === 'veip'" class="note">
          {{
            tr(
              'Registrer utført kjøp til faktisk pris. Eventuelle mottatte bonusaksjer føres separat som RSU.',
            )
          }}
        </p>
        <p v-if="choice === 'sale'" class="note">
          {{ tr('Eldste kjøp brukes først, uavhengig av bank.') }} <Help name="fifo" />
        </p>
        <label v-if="choice === 'rsu' || (day < '2006-01-01' && isBuy)"
          >{{ tr('Inngangsverdi per aksje · NOK') }}<input v-model="override" inputmode="decimal" required
        /></label>
        <div class="calcbox stack tight">
          <div class="between" v-if="espp">
            <span
              >{{ data.espp[day]?.fmv ? tr('Midlertidig verdi') : tr('Markedsverdi') }}
              {{ tr('per aksje') }} <Help name="basis" /></span
            ><strong>{{ marketPrice ? money(marketPrice) : tr('Mangler kurs') }}</strong>
          </div>
          <div class="between">
            <span>USD/NOK <Help name="fx" /></span
            ><strong>{{ effective ? fmt(effective, 4) : tr('Mangler kurs') }}</strong>
          </div>
          <small v-if="espp && data.espp[day] && data.espp[day].date !== day"
            >{{ tr('Handelsdag') }} {{ date(data.espp[day].date) }}</small
          >
          <small v-if="!fx && rate && rate.date !== day"
            >{{ tr('Siste valutakurs fra') }} {{ date(rate.date) }}</small
          >
          <div class="between">
            <span>{{ isBuy ? tr('Inngangsverdi') : tr('Netto salgsbeløp') }}</span><strong>{{
              n && preview ? kr(preview, 2) : '–'
            }}</strong>
          </div>
          <small v-if="!preview && n && espp && !override">{{
            tr(
              'Legg inn dokumentert verdi nedenfor eller fyll ut manglende kurser under «Kurser og satser».',
            )
          }}</small>
        </div>
        <details :open="!!old?.fx || !!old?.basis || !!old?.note || !!(espp && old?.price)">
          <summary>{{ tr('Flere valg') }} <ChevronDown /></summary>
          <div class="stack">
            <label v-if="choice !== 'rsu' && isBuy && day >= '2006-01-01'"
              >{{ tr('Dokumentert inngangsverdi per aksje · NOK')
              }}<input
                v-model="override"
                inputmode="decimal"
                :placeholder="tr('Bruk beregnet verdi')"
              /><small>{{ tr('Inkludert kostnader. Erstatter beregningen over.') }}</small></label
            >
            <label v-if="espp"
              >{{ tr('Betalt per aksje etter rabatt · USD')
              }}<input
                v-model="price"
                inputmode="decimal"
                :placeholder="
                  marketPrice ? tr('Anslag ') + fmt(esppPrice(marketPrice), 4, 2) : tr('Valgfritt')
                "
              /><small>{{
                tr('Brukes til å beregne rabatt og avkastning. Skjermingen er uendret.')
              }}</small></label
            >
            <label
              >{{ tr('Egen valutakurs · NOK per USD')
              }}<input inputmode="decimal" v-model="fx" :placeholder="tr('Bruk felles kurs')"
            /></label>
            <label
              >{{ tr('Notat') }}<input v-model="note" maxlength="500" :placeholder="tr('Valgfritt')"
            /></label>
          </div>
        </details>
      </template>
      <p
        class="notice"
        v-if="
          book.trades.some((t) => t.day === day && t.qty === n && t.kind === choice && t.id !== old?.id)
        "
      >
        {{ tr('Det finnes en lignende transaksjon. Sjekk at du ikke registrerer den to ganger.') }}
      </p>
      <p v-if="error" class="bad" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="button" class="danger push" v-if="old" @click="remove">
          <Trash2 />{{ tr('Slett') }}</button
        ><button type="button" @click="close">{{ tr('Avbryt') }}</button
        ><button class="primary">
          {{
            old
              ? tr('Lagre endring')
              : choice === 'sale'
                ? tr('Registrer salg')
                : choice === 'move'
                  ? tr('Flytt aksjer')
                  : tr('Legg til kjøp')
          }}
        </button>
      </div>
    </form>
  </Dialog>
</template>
