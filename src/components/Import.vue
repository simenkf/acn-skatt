<script setup lang="ts">
import { tr, translatedLabels } from '../lib/i18n'

import { computed, ref } from 'vue'
import { FileSpreadsheet, Pencil, Check, ArrowRight } from '@lucide/vue'
import Dialog from './Dialog.vue'
import { pastedRows, readExcel, type ImportRow } from '../lib/excel'
import { amount, date, key, quantity, rounds, type Trade } from '../lib/model'
import { book, bankOptions, customBankName, close, error, issue, modal, setTrades } from '../state'
const batch = modal.value === 'batch'
const paste = modal.value === 'paste'
const simple = modal.value === 'table'
const raw = ref('')
const advanced = ref(paste)
const failed = ref(false)
function switchFile() {
  error.value = ''
  modal.value = simple ? 'excel' : 'table'
}
const choices = translatedLabels({
  espp: 'ESPP',
  buy: 'Ordinært kjøp',
  reinvest: 'Reinvestering',
  veip: 'VEIP',
  rsu: 'RSU',
})
const rows = ref<(ImportRow & { bank: string; kind: keyof typeof choices })[]>([])
const selectedQty = computed(() => rows.value.filter((r) => r.selected).reduce((n, r) => n + r.qty, 0))
function preview(list: ImportRow[]) {
  error.value = ''
  inputs.value = {}
  rows.value = list.map((r) => ({ ...r, bank: 'UBS', kind: r.espp ? 'espp' : 'buy' }))
  if (!list.length) error.value = tr('Fant ingen kjøp.')
}
function pasteData() {
  if (raw.value.length > 1000000) {
    error.value = tr('Teksten er for lang.')
    return
  }
  try {
    preview(pastedRows(raw.value, book.value.trades))
  } catch (e) {
    rows.value = []
    issue(e)
  }
}
const inputs = ref<Record<string, string>>({}),
  reading = ref(false)
const periods = rounds.filter((d) => d >= '2006-01-01')
const chosen = computed(() =>
  batch
    ? periods.filter((d) => inputs.value[d]?.trim()).length
    : rows.value.filter((r) => r.selected).length,
)
const source = ref('')
async function read(file?: File) {
  if (!file) return
  if (reading.value) return
  reading.value = true
  failed.value = false
  advanced.value = false
  error.value = ''
  rows.value = []
  try {
    source.value = file.name
    const list = await readExcel(file, book.value.trades, simple)
    if (modal.value !== (simple ? 'table' : 'excel')) return
    preview(list)
    failed.value = !list.some((r) => !r.issue)
    if (failed.value && !error.value) error.value = tr('Ingen gyldige kjøp. Se kontrollen på hver rad.')
  } catch (e) {
    if (modal.value !== (simple ? 'table' : 'excel')) return
    failed.value = true
    issue(e)
    if (!(e instanceof Error) || !/^([A-ZÆØÅ])/.test(e.message))
      error.value = tr('Filen kunne ikke leses. Kontroller formatet.')
  } finally {
    reading.value = false
  }
}
function select(e: Event) {
  const input = e.target as HTMLInputElement
  void read(input.files?.[0])
  input.value = ''
}
function submit() {
  try {
    const tx: Trade[] = []
    if (batch) {
      for (const day of [...periods].reverse())
        if (inputs.value[day]?.trim()) {
          const qty = quantity(inputs.value[day])
          if (!qty || !Number.isInteger(qty)) throw Error(tr('Kontroller antall for ') + date(day) + '.')
          tx.push({ id: key(), day, qty, kind: 'espp', bank: 'UBS' })
        }
    } else {
      for (const row of rows.value)
        if (row.selected && !row.issue) {
          const price = amount(inputs.value[row.row])
          if (row.kind !== 'espp' && (!price || price <= 0))
            throw Error(tr('Kontroller verdien på rad ') + row.row + '.')
          if (!row.bank.trim()) throw Error(tr('Skriv navnet på banken.'))
          tx.push({
            id: key(),
            day: row.day,
            qty: row.qty,
            kind: row.kind,
            bank: customBankName(row.bank),
            note: row.note || undefined,
            price: ['espp', 'rsu'].includes(row.kind) ? undefined : price,
            basis: row.kind === 'rsu' ? price : undefined,
          })
        }
    }
    if (tx.length) setTrades([...book.value.trades, ...tx], tx.length + tr(' kjøp er lagt til.'))
  } catch (e) {
    issue(e)
  }
}
</script>
<template>
  <Dialog
    :title="
      batch
        ? tr('Flere ESPP-kjøp samtidig')
        : paste
          ? tr('Lim inn kjøp')
          : simple
            ? tr('Excel eller CSV')
            : tr('Tidligere kalkulator')
    "
    wide
    @dismiss="close"
  >
    <form class="stack" @submit.prevent="submit">
      <template v-if="batch">
        <p>
          {{
            tr(
              'Fyll ut antall hele aksjer for hvert kjøp i UBS. La resten stå tomme. Tidligere registrerte ESPP-kjøp kan redigeres under Transaksjoner.',
            )
          }}
        </p>
        <div class="batch">
          <label v-for="d in periods" :key="d"
            >{{ date(d) }}
            <input
              inputmode="numeric"
              v-model="inputs[d]"
              :disabled="book.trades.some((t) => t.kind === 'espp' && t.day === d)"
              :placeholder="
                book.trades.some((t) => t.kind === 'espp' && t.day === d) ? tr('Registrert') : tr('Antall')
              "
            />
          </label>
        </div>
      </template>
      <template v-else>
        <template v-if="paste">
          <label
            >{{ tr('Dato og antall, én handel per linje')
            }}<textarea
              v-model="raw"
              rows="5"
              placeholder="01.05.2024   12&#10;01.11.2024   8"
              @input="rows = []"
            ></textarea>
          </label>
          <small>{{
            tr(
              'Bruk dag.måned.år eller åååå-mm-dd. Skill kolonnene med tabulator, mellomrom eller semikolon. Skriv antall med bare sifre, for eksempel 1000.',
            )
          }}</small>
          <button type="button" @click="pasteData" :disabled="!raw.trim()">{{ tr('Forhåndsvis') }}</button>
        </template>
        <template v-else>
          <template v-if="!rows.length || failed">
            <template v-if="simple">
              <p>
                {{
                  tr(
                    'Velg en CSV-fil eller en Excel-fil (.xlsx) med kjøp i det første arket. Bruk bare to kolonner, med eller uten overskrifter.',
                  )
                }}
              </p>
              <div class="sample-import">
                <div>
                  <b>{{ tr('A · Dato') }}</b><span>01.05.2024</span><span>01.11.2024</span>
                </div>
                <div>
                  <b>{{ tr('B · Antall aksjer') }}</b><span>12</span><span>8</span>
                </div>
              </div>
              <small>{{
                tr(
                  'Bruk dag.måned.år, åååå-mm-dd eller datofelt i Excel. I CSV kan du bruke semikolon, komma eller tabulator.',
                )
              }}</small>
            </template>
            <p v-else>
              {{
                tr(
                  'Velg Excel-filen fra skjermingskalkulatoren som ble delt tidligere. Den må inneholde arket «Transjer». Vi leser kjøpsdato, antall, ticker og notat lokalt i nettleseren.',
                )
              }}
            </p>
          </template>
          <label
            class="drop"
            :class="{ 'file-picked': !!source }"
            @dragover.prevent
            @drop.prevent="read($event.dataTransfer?.files[0])"
            ><FileSpreadsheet /><span>{{
              reading
                ? tr('Leser …')
                : source ||
                  (simple
                    ? tr('Velg eller slipp en Excel- eller CSV-fil her')
                    : tr('Velg eller slipp en Excel-fil her'))
            }}</span
            ><b v-if="source && !reading">{{ tr('Bytt fil') }}</b
            ><input
              class="sr"
              type="file"
              :disabled="reading"
              :accept="simple ? '.xlsx,.csv' : '.xlsx'"
              @change="select"
          /></label>
          <div v-if="failed" class="notice stack tight">
            <span v-if="error" role="alert">{{ error }}</span>
            <span>{{
              simple
                ? tr(
                    'Bruker du den tidligere kalkulatoren? Den har en egen import som leser arket «Transjer».',
                  )
                : tr(
                    'Du kan også kopiere kjøpsdato og antall aksjer til en ny fil med to kolonner. Lagre som Excel eller CSV.',
                  )
            }}</span>
            <button type="button" class="link" @click="switchFile">
              {{
                simple ? tr('Åpne import fra tidligere kalkulator') : tr('Bytt til enkel Excel eller CSV')
              }}
              <ArrowRight />
            </button>
          </div>
        </template>
        <template v-if="rows.length">
          <datalist id="import-banks">
            <option v-for="b in bankOptions" :key="b">{{ b }}</option>
          </datalist>
          <div class="between wrap import-summary">
            <strong
              >{{ chosen }} {{ tr('av') }} {{ rows.length }} {{ tr('rader valgt ·') }} {{ selectedQty }}
              {{ tr('aksjer ·') }} {{ rows.length - chosen }} {{ tr('utelatt') }}</strong
            ><button type="button" class="link" @click="rows.forEach((i) => (i.selected = false))">
              {{ tr('Fjern valg') }}
            </button>
          </div>
          <div class="between wrap import-options">
            <small>{{ tr('Standardvalg for vanlige kjøpsrunder') }} · <b>ESPP · UBS</b></small>
            <button type="button" class="small" :aria-expanded="advanced" @click="advanced = !advanced">
              <Check v-if="advanced" /><Pencil v-else />{{
                advanced ? tr('Vis enkel oversikt') : tr('Rediger type og bank')
              }}
            </button>
          </div>
          <div class="scroll batch-table">
            <table>
              <thead>
                <tr>
                  <th>{{ tr('Rad') }}</th>
                  <th>{{ tr('Dato') }}</th>
                  <th>{{ tr('Antall') }}</th>
                  <th v-if="advanced">{{ tr('Type og bank') }}</th>
                  <th>{{ tr('Kontroll') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in rows" :key="r.row">
                  <td>
                    <label class="check"
                      ><input type="checkbox" v-model="r.selected" :disabled="!!r.issue" />{{
                        r.row
                      }}</label
                    >
                  </td>
                  <td>{{ date(r.day) }}</td>
                  <td>{{ r.qty || '–' }}</td>
                  <td v-if="advanced">
                    <template v-if="!r.issue"
                      ><select
                        v-model="r.kind"
                        :aria-label="tr('Type rad ') + r.row"
                        @change="inputs[r.row] = ''"
                      >
                        <option v-for="(label, k) of choices" :key="k" :value="k">{{ label }}</option>
                      </select>
                      <input
                        v-model="r.bank"
                        list="import-banks"
                        maxlength="60"
                        :aria-label="tr('Bank rad ') + r.row"
                    /></template>
                  </td>
                  <td>
                    <span v-if="r.issue">{{ r.issue }}</span><template v-else
                      ><small v-if="!advanced && (r.kind !== 'espp' || r.bank !== 'UBS')"
                        >{{ choices[r.kind] }} · {{ r.bank }}</small
                      >
                      <span v-if="r.duplicate" class="tag warn">{{ tr('Mulig duplikat') }}</span>
                      <small v-if="!r.espp">{{ tr('Utenom vanlig runde') }}</small><small
                        v-if="r.qty > 10000"
                        >{{ tr('Kontroller antall') }}</small
                      >
                      <input
                        v-if="r.kind !== 'espp' && r.selected"
                        :aria-label="tr('Pris rad ') + r.row"
                        v-model="inputs[r.row]"
                        inputmode="decimal"
                        :placeholder="r.kind === 'rsu' ? tr('NOK per aksje') : tr('USD per aksje')"
                        required
                    /></template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <small>{{
            advanced
              ? tr(
                  'Duplikater og andre kjøpsdatoer må velges manuelt. Angi USD per aksje ved ordinære kjøp og NOK per aksje for RSU.',
                )
              : tr(
                  'Duplikater og datoer utenom vanlige kjøpsrunder må velges manuelt. Salg registreres separat.',
                )
          }}</small>
        </template>
      </template>
      <p v-if="error && !failed" role="alert" class="bad">{{ error }}</p>
      <div class="actions">
        <button type="button" @click="close">{{ tr('Avbryt') }}</button><button
          class="primary"
          :disabled="!chosen || reading"
        >
          {{ tr('Legg til') }} {{ chosen }} {{ tr('kjøp') }}
        </button>
      </div>
    </form>
  </Dialog>
</template>
