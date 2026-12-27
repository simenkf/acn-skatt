<script setup lang="ts">
import { tr } from '../lib/i18n'
import { ref, computed } from 'vue'
import { Download, FolderOpen, FilePlus, Save, LockKeyhole, HardDrive, Home } from '@lucide/vue'
import Dialog from './Dialog.vue'
import {
  close,
  modal,
  error,
  save,
  openFile,
  busy,
  unlock,
  protectedFile,
  fileName,
  reset,
  draft,
  draftEnabled,
  clearDraft,
  restore,
  toggleDraft,
  activeSave,
  isDemo,
  canWriteCurrent,
  exitPortfolio,
  stopAuto,
} from '../state'
import { direct } from '../lib/files'
const password = ref(''),
  again = ref(''),
  secure = ref(protectedFile.value)
const auto = ref(activeSave.value),
  changePassword = ref(false)
const mode = ref<'choose' | 'download' | 'current'>(
  direct ? (canWriteCurrent.value ? 'current' : 'choose') : 'download',
)
const chooseNewSecret = computed(() => secure.value && (!protectedFile.value || changePassword.value))
function submit() {
  if (modal.value === 'unlock') {
    unlock(password.value)
    return
  }
  if (chooseNewSecret.value && (password.value.length < 10 || password.value !== again.value)) {
    error.value = tr('Bruk minst 10 tegn og gjenta samme passord.')
    return
  }
  save(
    secure.value ? (chooseNewSecret.value ? password.value : undefined) : '',
    mode.value,
    auto.value && mode.value !== 'download',
  )
}
const upload = ref<HTMLInputElement>()
function choose(e: Event) {
  const target = e.target as HTMLInputElement
  const f = target.files?.[0]
  if (f) openFile(f)
  target.value = ''
}
function disable() {
  auto.value = false
  stopAuto()
}
const online = location.protocol.startsWith('http')
</script>
<template>
  <Dialog v-if="modal === 'file'" :title="tr('Min portefølje')" @dismiss="close">
    <div class="stack">
      <p>
        {{ fileName || tr('Lokal portefølje') }} ·
        {{
          isDemo ? tr('Eksempeldata') : activeSave ? tr('Automatisk lagring er på') : tr('Manuell lagring')
        }}
      </p>
      <button class="primary" @click="direct ? openFile() : upload?.click()">
        <FolderOpen />{{ tr('Åpne fil') }}
      </button>
      <button class="link" v-if="direct" @click="upload?.click()">
        {{ tr('Åpne en kopi via nettleseren') }}
      </button>
      <input type="file" accept=".json" hidden ref="upload" @change="choose" />
      <a v-if="online" class="offline-link" href="./ACN-Skatt.html" download="ACN-Skatt.html"
        ><Download />{{ tr('Last ned frakoblet versjon') }}</a
      >
      <button v-if="!isDemo" @click="modal = 'save'"><Save />{{ tr('Lagring og sikkerhetskopi') }}</button>
      <button v-if="activeSave" :disabled="busy" @click="disable">
        {{ tr('Slå av automatisk lagring') }}
      </button>
      <button @click="reset()"><FilePlus />{{ tr('Start tom portefølje') }}</button>
      <button @click="exitPortfolio"><Home />{{ tr('Lukk og gå til start') }}</button>
      <template v-if="!isDemo">
        <hr />
        <h3><HardDrive /> {{ tr('Utkast på denne enheten') }}</h3>
        <p class="note">
          {{
            tr(
              'Valgfritt. Andre som bruker samme nettleserprofil, kan lese et ukryptert utkast. Ta vare på JSON-filen selv om du velger dette.',
            )
          }}
        </p>
        <label v-if="!protectedFile" class="check"
          ><input type="checkbox" :checked="draftEnabled" @change="toggleDraft" />{{
            tr('Lagre lokalt utkast fortløpende')
          }}</label
        >
        <div class="between" v-if="draft">
          <button @click="restore">{{ tr('Gjenopprett utkast') }}</button><button
            class="danger"
            @click="clearDraft"
          >
            {{ tr('Slett utkast') }}
          </button>
        </div>
      </template>
      <p class="bad" v-if="error">{{ error }}</p>
    </div></Dialog
  >
  <Dialog
    v-else
    :title="modal === 'unlock' ? tr('Lås opp porteføljen') : tr('Lagre som JSON')"
    @dismiss="!busy && close()"
  >
    <form @submit.prevent="submit" class="stack">
      <template v-if="modal === 'save'">
        <p>
          {{
            tr(
              'Ta vare på den nyeste filen et privat sted, for eksempel i iCloud Drive eller OneDrive. Åpne den igjen neste gang.',
            )
          }}
        </p>
        <details class="contents">
          <summary>{{ tr('Hva inneholder filen?') }}</summary>
          <p>
            {{
              tr(
                'Kjøp, salg og flyttinger med dato, antall, bank, egne priser, inngangsverdier, gebyrer, valutakurser og notater, samt V2A-perioder per bank. Filformat og versjon følger med.',
              )
            }}
          </p>
          <p>
            {{
              tr(
                'Valgte kjøp ved delsalg, runder du hoppet over og valg av utbetalende bank følger også med.',
              )
            }}
          </p>
          <p>{{ tr('Felles kurser, beregninger og midlertidige valg lagres ikke i filen.') }}</p>
        </details>
        <label v-if="direct"
          >{{ tr('Lagringsmåte')
          }}<select v-model="mode">
            <option v-if="canWriteCurrent" value="current">{{ tr('Oppdater') }} {{ fileName }}</option>
            <option value="choose">{{ tr('Velg fil og plassering') }}</option>
            <option value="download">{{ tr('Last ned en kopi') }}</option>
          </select></label
        >
        <div class="calcbox stack tight">
          <label class="toggle-option" v-if="mode !== 'download'"
            ><input type="checkbox" role="switch" v-model="auto" />{{
              tr('Automatisk lagring i denne økten')
            }}</label
          >
          <small v-if="mode === 'current' && !auto"
            >{{ tr('Når du klikker «Oppdater fil», erstattes innholdet i') }} {{ fileName
            }}{{ tr('. Senere endringer må lagres manuelt.') }}</small
          >
          <small v-else-if="auto && mode !== 'download'">{{
            tr(
              'Etter lagring overskrives den valgte filen hver gang du gjør en endring. Valget slås av neste gang du åpner appen.',
            )
          }}</small>
          <small v-else-if="mode === 'download'"
            >{{ tr('Hver nedlasting gir en ny kopi. Husk å laste ned på nytt etter endringer.') }}
            {{ activeSave ? tr('Automatisk lagring fortsetter i den opprinnelige filen.') : '' }}</small
          >
          <small>{{
            tr(
              'Automatisk lagring krever filtilgang, for eksempel i Chrome eller Edge på datamaskin. I Safari lagrer du manuelt.',
            )
          }}</small>
        </div>
        <label class="toggle-option"
          ><input type="checkbox" v-model="secure" />{{ tr('Beskytt filen med passord') }}</label
        >
        <p v-if="!secure" class="note">
          {{ protectedFile ? tr('Den nye filen blir ukryptert. ') : ''
          }}{{
            tr(
              'Vi anbefaler å lagre uten passord hvis filen ligger privat og bare du har tilgang. Alle som får tak i filen, kan lese den.',
            )
          }}
        </p>
        <label v-else-if="protectedFile" class="check"
          ><input type="checkbox" v-model="changePassword" />{{ tr('Velg nytt passord') }}</label
        >
      </template>
      <template v-if="chooseNewSecret || modal === 'unlock'">
        <label
          >{{ tr('Passord')
          }}<input
            type="password"
            v-model="password"
            :autocomplete="modal === 'unlock' ? 'current-password' : 'new-password'"
            required
        /></label>
        <template v-if="modal === 'save'"
          ><label
            >{{ tr('Gjenta passord')
            }}<input v-model="again" type="password" autocomplete="new-password" required
          /></label>
          <small>{{
            tr(
              'Minst 10 tegn. Passordet kan ikke gjenopprettes. Et aktivt ukryptert utkast slettes ved kryptering.',
            )
          }}</small></template
        >
      </template>
      <p v-if="error" role="alert" class="bad">{{ error }}</p>
      <div class="actions">
        <button type="button" @click="close" :disabled="busy">{{ tr('Avbryt') }}</button>
        <button class="primary" :disabled="busy">
          <template v-if="modal === 'unlock'"><LockKeyhole />{{ tr('Lås opp') }}</template
          ><template v-else-if="mode === 'download'"><Download />{{ tr('Last ned fil') }}</template
          ><template v-else
            ><Save />{{ mode === 'current' ? tr('Oppdater fil') : tr('Velg fil og lagre') }}</template
          >
        </button>
      </div>
    </form>
  </Dialog>
</template>
