<script setup lang="ts">
import logo from './assets/kurslinje.svg?inline'
import Disclaimer from './components/Disclaimer.vue'
import Creator from './components/Creator.vue'
import Donation from './components/Donation.vue'
import { tr } from './lib/i18n'
import { offerTour, startTour } from './lib/tour'
import { keys, shortcut } from './lib/shortcuts'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Calculator,
  Undo2,
  Redo2,
  LayoutDashboard,
  ArrowLeftRight,
  FileText,
  ShieldCheck,
  Coins,
  Landmark,
  Database,
  BookOpen,
  Plus,
  FolderOpen,
  Menu,
  X,
  Moon,
  Sun,
  Save,
  ChevronDown,
  ListPlus,
  LockKeyhole,
  HardDrive,
  Check,
  Info,
} from '@lucide/vue'
import {
  undoStack,
  redoStack,
  stepHistory,
  inventory,
  missingRounds,
  activeSave,
  entered,
  tourRequested,
  touring,
  exitPortfolio,
  temporaryV2A,
  busy,
  changes,
  closeMode,
  paymentMode,
  dirty,
  edit,
  error,
  fileName,
  go,
  has,
  isDemo,
  menu,
  message,
  modal,
  newDay,
  openFile,
  page,
  pages,
  reports,
  selected,
  type Page,
} from './state'
import Simulator from './components/Simulator.vue'
import Language from './components/Language.vue'
import Version from './components/Version.vue'
import Lot from './components/Lot.vue'
import KeyTip from './components/KeyTip.vue'
import { date } from './lib/model'
import { expiring } from './lib/dividends'
import { direct } from './lib/files'
import YearPicker from './components/YearPicker.vue'
import Welcome from './components/Welcome.vue'
import Home from './components/Home.vue'
import Annual from './components/Annual.vue'
import Trades from './components/Trades.vue'
import Data from './components/Data.vue'
import TradeForm from './components/TradeForm.vue'
import InvalidFile from './components/InvalidFile.vue'
import Import from './components/Import.vue'
import FileMenu from './components/FileMenu.vue'
import PatchForm from './components/PatchForm.vue'
const icons = {
  home: LayoutDashboard,
  trades: ArrowLeftRight,
  report: FileText,
  shield: ShieldCheck,
  div: Coins,
  tax: Landmark,
  data: Database,
  help: BookOpen,
  simulate: Calculator,
}
const groups: { title: string; items: Page[] }[] = [
  { title: 'Portefølje', items: ['home', 'trades', 'report'] },
  { title: 'Innsikt', items: ['div', 'shield', 'tax'] },
  { title: 'Verktøy', items: ['simulate', 'data'] },
  { title: 'Hjelp og veiledning', items: ['help'] },
]
const dark = ref(false)
try {
  dark.value = localStorage.getItem('acn-theme') === 'dark'
} catch {}
watch(
  dark,
  (d) => {
    document.documentElement.dataset.theme = d ? 'dark' : 'light'
    try {
      localStorage.setItem('acn-theme', d ? 'dark' : 'light')
    } catch {}
  },
  { immediate: true },
)
const file = ref<HTMLInputElement>()
const examples = computed(() => touring.value || isDemo.value)
const showYears = computed(() => has.value && ['report', 'shield'].includes(page.value))
const problem = computed(() => inventory.value.issues[0])
function open() {
  if (direct) openFile()
  else file.value?.click()
}
function read(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  if (f) openFile(f)
  input.value = ''
}
watch(
  () => pages[page.value],
  () => (document.title = pages[page.value] + ' · ACN Skatt'),
  { immediate: true },
)
onMounted(() => window.addEventListener('keydown', shortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', shortcut))
const reload = () => location.reload()
watch(
  tourRequested,
  (requested) => {
    if (!requested) return
    tourRequested.value = false
    offerTour()
  },
  { flush: 'post' },
)
function showFileMenu() {
  modal.value = 'file'
  menu.value = false
}
</script>
<template>
  <input type="file" accept=".json" class="json-input" ref="file" hidden @change="read" />
  <Welcome v-if="!entered" @open="open" />
  <template v-else>
    <a class="skip" href="#main" @click.prevent="($refs.content as HTMLElement).focus()">{{
      tr('Gå til innhold')
    }}</a>
    <div class="layout" @keydown.esc="menu = false">
      <button
        v-if="menu"
        class="backdrop"
        @click="menu = false"
        :aria-label="tr('Lukk navigasjon')"
      ></button>
      <aside :class="{ open: menu }">
        <div class="brand">
          <a href="#home" @click.prevent="go('home')">
            <img class="logo" :src="logo" alt="" />ACN <b>Skatt</b>
          </a>
          <button class="icon mobile" @click="menu = false" :aria-label="tr('Lukk meny')"><X /></button>
        </div>
        <nav>
          <div v-for="group in groups" :key="group.title">
            <h4>{{ tr(group.title) }}</h4>
            <a
              v-for="k in group.items"
              :key="k"
              :class="{ active: k === page }"
              :aria-current="page === k ? 'page' : undefined"
              :href="'#' + k"
              @click.prevent="go(k)"
              ><component :is="icons[k]" />{{ pages[k] }}</a
            >
          </div>
        </nav>
        <div class="sidefoot">
          <button class="fileitem" @click="showFileMenu">
            <span class="tile"><HardDrive /></span
            ><span
              ><strong>{{ examples ? tr('Eksempeldata') : fileName || tr('Min portefølje') }}</strong
              ><small>{{
                examples
                  ? tr('Endringer forkastes')
                  : busy
                    ? tr('Lagrer …')
                    : dirty
                      ? tr('Ulagrede endringer')
                      : activeSave
                        ? tr('Automatisk lagring')
                        : fileName
                          ? tr('Manuell lagring')
                          : tr('Lokalt på enheten')
              }}</small></span
            ><ChevronDown />
          </button>
        </div>
      </aside>
      <div class="surface">
        <header>
          <div class="between container">
            <div class="flex">
              <button class="icon mobile" :aria-label="tr('Åpne meny')" @click="menu = true">
                <Menu /></button
              ><span class="mobile-brand">ACN <b>Skatt</b></span>
              <div class="breadcrumb">
                <span>ACN Skatt</span><i>/</i><strong>{{ pages[page] }}</strong>
              </div>
            </div>
            <div class="flex">
              <div class="flex history" v-if="!touring && (undoStack.length || redoStack.length)">
                <button
                  class="icon"
                  :aria-label="tr('Angre')"
                  :disabled="!undoStack.length"
                  @click="stepHistory(true)"
                >
                  <Undo2 /><KeyTip :label="tr('Angre')" :keys="keys.undo" />
                </button>
                <button
                  class="icon"
                  :aria-label="tr('Gjør om')"
                  :disabled="!redoStack.length"
                  @click="stepHistory(false)"
                >
                  <Redo2 /><KeyTip :label="tr('Gjør om')" :keys="keys.redo" />
                </button>
              </div>
              <Language /><button
                class="icon"
                :aria-label="dark ? tr('Lys modus') : tr('Mørk modus')"
                @click="dark = !dark"
              >
                <Sun v-if="dark" /><Moon v-else />
              </button>
              <span class="divider"></span>

              <button class="quiet" @click="open"><FolderOpen />{{ tr('Åpne fil') }}</button>
              <button v-if="touring" data-tour="save" class="primary" aria-disabled="true">
                <Save />{{ tr('Lagre fil') }}
              </button>
              <button
                v-else-if="!isDemo"
                :class="{ primary: dirty }"
                @click="modal = 'save'"
                :disabled="busy"
              >
                <Check v-if="activeSave && !dirty" /><Save v-else />{{
                  busy ? tr('Lagrer …') : activeSave && !dirty ? tr('Lagret') : tr('Lagre fil')
                }}<KeyTip class="end" :label="tr('Lagre')" :keys="keys.save" />
              </button>
            </div>
          </div>
        </header>
        <main id="main" class="container" ref="content" tabindex="-1">
          <div v-if="examples" class="ribbon between wrap">
            <span><Info /> {{ tr('Du ser eksempeltall. Endringer lagres ikke.') }}</span
            ><button v-if="!touring" class="small" @click="exitPortfolio">{{ tr('Avslutt demo') }}</button>
          </div>
          <div v-if="dirty && !activeSave && !examples" class="save-reminder">
            <Save /><span>{{ tr('Ulagrede endringer. Husk å lagre JSON-filen før du avslutter.') }}</span
            ><button class="link" @click="modal = 'save'">{{ tr('Lagre nå') }}</button>
          </div>
          <div v-if="newDay" class="notice between wrap" role="status">
            <span>{{
              tr('Datoen er endret siden du åpnet appen. Lagre endringer og last siden på nytt.')
            }}</span><button class="link" @click="reload">{{ tr('Last på nytt') }}</button>
          </div>
          <div v-if="temporaryV2A.size && page !== 'tax'" class="ribbon between wrap">
            <span
              >{{ tr('V2A er endret for') }} {{ temporaryV2A.size }}
              {{ temporaryV2A.size === 1 ? tr('utbetaling') : tr('utbetalinger') }}
              {{ tr('i denne økten.') }}</span
            ><button class="link" @click="go('tax')">{{ tr('Vis trekk') }}</button>
          </div>
          <div
            v-if="(changes.length || closeMode || paymentMode) && page !== 'data'"
            class="notice between wrap"
          >
            <span
              ><template v-if="closeMode">{{ tr('Sammenligning med sluttkurs er aktiv. ') }}</template>
              <template v-if="paymentMode"
                >{{ tr('Utbetalingsdato styrer skatteår og norsk sats for utbytte.') }}
              </template>
              <template v-if="changes.length"
                >{{
                  changes.length === 1
                    ? tr('Én midlertidig verdi er i bruk.')
                    : changes.length + tr(' midlertidige verdier er i bruk.')
                }}
              </template>
              {{ tr('Endringer forsvinner ved ny innlasting.') }}</span
            ><button class="link" @click="go('data')">{{ tr('Vis verdier') }}</button>
          </div>
          <div class="bad between" role="alert" v-if="error && !modal">
            {{ error }}<button class="icon" @click="error = ''"><X /></button>
          </div>
          <div class="pagehead" v-if="has || page !== 'home'">
            <h1>{{ pages[page] }}</h1>
            <div id="page-actions" class="flex wrap">
              <YearPicker v-if="showYears" v-model="selected" :years="reports.map((r) => r.y)" />
              <button v-if="page === 'help'" class="primary" data-tour="restart" @click="startTour">
                {{ tr('Start omvisning') }}
              </button>
              <button v-if="page === 'home'" class="primary" @click="edit()">
                <Plus />{{ tr('Legg til kjøp') }}
              </button>
            </div>
          </div>
          <div
            class="notice between wrap"
            v-if="problem && ['report', 'trades', 'home', 'tax'].includes(page)"
          >
            <span
              >{{ problem.t.bank }} · {{ date(problem.t.day) }} {{ tr('· Mangler') }} {{ problem.missing }}
              {{ tr('aksjer på handelsdagen. Kontroller bank eller flytting.') }}</span
            >
            <button class="link" @click="edit(problem.t.kind, problem.t)">{{ tr('Se handel') }}</button>
          </div>
          <div class="notice between wrap" v-if="expiring.length && ['tax', 'home'].includes(page)">
            <span
              >{{ tr('V2A utløper snart ·') }}
              {{ expiring.map((c) => c.bank + ' ' + date(c.last)).join(', ') }}</span
            >
            <button v-if="page === 'home'" class="link" @click="go('tax')">
              {{ tr('Se påminnelse') }}
            </button>
          </div>
          <div v-if="page === 'home' && missingRounds.length && !examples" class="between wrap ribbon">
            <span>{{ tr('Mulige manglende ESPP-kjøp ·') }} {{ missingRounds.length }}</span
            ><button class="link" @click="go('trades')">{{ tr('Se kjøpsrunder') }}</button>
          </div>
          <Data v-if="page === 'help' || page === 'data'" />
          <Trades v-else-if="page === 'trades'" />
          <section v-else-if="!has" class="card empty-book stack">
            <span class="tile"><ListPlus /></span>
            <h2>{{ tr('Slik kommer du i gang') }}</h2>
            <ol class="stack tight">
              <li>{{ tr('Registrer alle kjøp og eventuelle salg under «Transaksjoner».') }}</li>
              <li>
                {{ tr('Vi beregner utbytte, skjerming og gevinst eller tap automatisk.') }}
              </li>
              <li>
                {{ tr('Velg år under «Skattemelding» for å finne tallene du skal føre.') }}
              </li>
            </ol>
            <p>{{ tr('Lagre porteføljen som en JSON-fil og ta vare på den til neste gang.') }}</p>
            <div class="flex wrap">
              <button class="primary" @click="edit()"><Plus />{{ tr('Legg til kjøp') }}</button>
              <button @click="modal = 'batch'"><ListPlus />{{ tr('Flere ESPP-kjøp samtidig') }}</button>
            </div>
            <button class="link" @click="exitPortfolio">{{ tr('Tilbake til start') }}</button>
          </section>
          <Simulator v-else-if="page === 'simulate'" />
          <Home v-else-if="page === 'home'" />
          <Annual v-else />
          <footer>
            <div class="footer-info"><Creator /><Donation /><Disclaimer /></div>
            <div class="footer-tools">
              <span><LockKeyhole />{{ tr('Tallene dine behandles lokalt') }}</span
              ><Version />
            </div>
          </footer>
        </main>
      </div>
    </div>
  </template>
  <InvalidFile v-if="modal === 'invalid'" @retry="open" />
  <Lot v-if="modal === 'lot'" />
  <TradeForm v-if="modal === 'edit'" />
  <Import
    v-if="modal === 'excel' || modal === 'table' || modal === 'batch' || modal === 'paste'"
    :key="modal"
  />
  <PatchForm v-if="modal === 'patch'" />
  <FileMenu v-if="modal === 'file' || modal === 'save' || modal === 'unlock'" :key="modal" />
  <div v-if="message && !touring" role="status" class="toast">{{ message }}</div>
</template>
