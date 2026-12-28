<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, Pencil, Trash2, Download } from '@lucide/vue'
import { book, bankList, bankOptions, customBankName, commit, temporaryV2A, issue, error } from '../state'
import { date, today, validUntil } from '../lib/model'
import { certificateActive, certEnd } from '../lib/estimates'
import { calendar, reminderDate } from '../lib/dividends'
import { tr } from '../lib/i18n'
import Help from './Help.vue'
import Dialog from './Dialog.vue'

const editing = ref<number>()
const from = ref(today)
const customEnd = ref('')
const bank = ref('UBS')
const customBank = ref('')
const chosenBank = computed(() => bank.value || customBankName(customBank.value))
const proposed = computed(() => (from.value ? validUntil(from.value) : ''))
const until = computed({
  get: () => customEnd.value || proposed.value,
  set: (s: string) => (customEnd.value = s === proposed.value ? '' : s),
})
const duplicate = computed(() =>
  book.value.certificates.some(
    (c, i) => i !== editing.value && c.bank === chosenBank.value && c.from === from.value,
  ),
)
const leads = ref<Record<string, number>>({})
const lead = (id: string) => leads.value[id] ?? 90
const periods = computed(() =>
  book.value.certificates
    .map((c, i) => ({ ...c, i, last: certEnd(c), id: c.bank + '|' + c.from }))
    .sort((a, b) => b.last.localeCompare(a.last)),
)
function edit(i = -1) {
  const c = book.value.certificates[i]
  bank.value = c?.bank ?? (bankList.value.includes('UBS') ? 'UBS' : (bankList.value[0] ?? 'UBS'))
  customBank.value = ''
  from.value = c?.from ?? today
  customEnd.value = c?.until ?? ''
  error.value = ''
  editing.value = i
}
function dismiss() {
  editing.value = undefined
  error.value = ''
}
function remove(i: number) {
  commit(
    { ...book.value, certificates: book.value.certificates.filter((_, index) => index !== i) },
    tr('V2A-fritaket er fjernet.'),
  )
}
function save() {
  if (
    editing.value == null ||
    !chosenBank.value ||
    duplicate.value ||
    !until.value ||
    until.value < from.value
  )
    return
  const certificates = [...book.value.certificates]
  const c = {
    bank: chosenBank.value,
    from: from.value,
    ...(until.value !== proposed.value ? { until: until.value } : {}),
  }
  if (editing.value < 0) certificates.push(c)
  else certificates[editing.value] = c
  try {
    commit({ ...book.value, certificates }, tr('V2A er registrert i porteføljen.'))
    temporaryV2A.value = new Set(
      [...temporaryV2A.value].filter(
        (key) => !certificateActive(book.value, key.slice(0, 10), key.slice(11)),
      ),
    )
    editing.value = undefined
  } catch (e) {
    issue(e)
  }
}
</script>
<template>
  <div class="card v2a-periods">
    <div class="between wrap">
      <h2>{{ tr('V2A-fritak') }} <Help name="tax" /></h2>
      <button class="primary small v2a-add" @click="edit()"><Plus />{{ tr('Legg til V2A') }}</button>
    </div>
    <div v-for="c in periods" :key="c.id" class="certificate-row">
      <div class="v2a-info">
        <b>{{ c.bank }}</b>
        <small
          >{{ date(c.from) }} – {{ date(c.last) }}
          <span v-if="c.last < today">· {{ tr('Utløpt') }}</span></small
        >
      </div>
      <div v-if="c.last >= today" class="reminder-group">
        <select
          :aria-label="tr('Påminnelse før utløp') + ' · ' + c.bank"
          :value="lead(c.id)"
          @change="leads[c.id] = Number(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="days in [7, 14, 30, 60, 90, 180]" :value="days" :key="days">
            {{ days }} {{ tr('dager før') }}
          </option>
        </select>
        <button
          class="small"
          :title="
            tr('Påminnelse om fornyelse') + ' · ' + date(reminderDate(c.last, lead(c.id))) + ' (.ics)'
          "
          @click="calendar(c.last, lead(c.id))"
        >
          <Download />{{ tr('Påminnelse om fornyelse') }}
        </button>
        <small v-if="reminderDate(c.last, lead(c.id)) === today">{{
          tr('Påminnelsen legges til i dag.')
        }}</small>
      </div>
      <div class="flex">
        <button
          class="icon"
          :aria-label="tr('Rediger V2A') + ' · ' + c.bank + ' ' + date(c.from)"
          @click="edit(c.i)"
        >
          <Pencil />
        </button>
        <button
          class="icon"
          :aria-label="tr('Fjern V2A') + ' · ' + c.bank + ' ' + date(c.from)"
          @click="remove(c.i)"
        >
          <Trash2 />
        </button>
      </div>
    </div>
    <Teleport to="body">
      <Dialog
        v-if="editing != null"
        :title="editing < 0 ? tr('Legg til V2A') : tr('Rediger V2A')"
        @dismiss="dismiss"
      >
        <form class="stack" @submit.prevent="save">
          <label
            >{{ tr('Bank')
            }}<select v-model="bank">
              <option v-for="b in bankOptions" :key="b">{{ b }}</option>
              <option value="">{{ tr('Annen bank …') }}</option>
            </select></label
          >
          <label v-if="!bank"
            >{{ tr('Navn på bank') }}
            <input required v-model="customBank" maxlength="60" autocomplete="off" />
            <small v-if="customBank.trim() && customBank.trim() !== chosenBank"
              >{{ tr('Bruker eksisterende bank') }} · {{ chosenBank }}</small
            >
          </label>
          <label
            >{{ tr('Aktiv fra') }}<input type="date" required v-model="from" min="2009-09-01" :max="today"
          /></label>
          <label
            >{{ tr('Gyldig til og med')
            }}<input type="date" required v-model="until" :min="from" max="9999-12-31"
          /></label>
          <div>
            <p class="note">
              {{
                tr(
                  'Forslaget bygger på aktiveringsåret. Fritaket gjelder normalt ut det femte året etter utstedelsesåret. Sjekk nøyaktig utløpsdato i',
                )
              }}
              <a href="https://ecerts.globetax.com/" target="_blank" rel="noreferrer">eCerts</a>.
            </p>
            <button v-if="customEnd && proposed" type="button" class="link" @click="customEnd = ''">
              {{ tr('Bruk foreslått dato') }} · {{ date(proposed) }}
            </button>
          </div>
          <p v-if="duplicate || error" role="alert" class="bad">
            {{ duplicate ? tr('Du har allerede et fritak for denne banken med samme startdato.') : error }}
          </p>
          <button class="primary" :disabled="!chosenBank || duplicate">{{ tr('Lagre V2A') }}</button>
        </form>
      </Dialog>
    </Teleport>
  </div>
</template>
