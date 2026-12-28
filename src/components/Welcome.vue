<script setup lang="ts">
import logo from '../assets/kurslinje.svg?inline'
import Disclaimer from './Disclaimer.vue'
import Dialog from './Dialog.vue'
import DemoChart from './DemoChart.vue'
import Creator from './Creator.vue'
import { tr } from '../lib/i18n'
import {
  ArrowRight,
  Table2,
  FileSpreadsheet,
  FolderOpen,
  FilePlus2,
  Play,
  ShieldCheck,
  X,
} from '@lucide/vue'
import Language from './Language.vue'
import Version from './Version.vue'
import { ref } from 'vue'
import { openFile, modal, reset, restore, draft, error, close } from '../state'
const dragging = ref(false)
function drop(e: DragEvent) {
  dragging.value = false
  const files = e.dataTransfer?.files
  if (files?.length === 1) void openFile(files[0])
  else error.value = tr('Slipp én JSON-fil om gangen.')
}
defineEmits<{ open: [] }>()
</script>
<template>
  <main class="entrance" @dragover.prevent @drop.prevent="drop">
    <section class="welcome">
      <div class="welcome-banner">
        <div class="hero-content">
          <div class="brand"><img class="logo" :src="logo" alt="" />ACN <b>Skatt</b></div>
          <h1>
            {{ tr('Fra aksjekjøp til') }}<br /><em>{{ tr('skattemelding.') }}</em>
          </h1>
          <p>
            {{
              tr(
                'Registrer kjøp og salg av Accenture-aksjer. Vi beregner tallene du trenger til skattemeldingen.',
              )
            }}
          </p>
        </div>
        <svg class="illustration" viewBox="0 0 470 382" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="panel" x1="0" x2=".9" y1="1" y2="0">
              <stop stop-color="#5128c9" />
              <stop offset="1" stop-color="#8869ff" />
            </linearGradient>
            <linearGradient id="front" x1="0" x2="0" y2="1">
              <stop stop-color="#fff" />
              <stop offset="1" stop-color="#f6f5ff" />
            </linearGradient>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stop-color="#a58afa" stop-opacity=".6" />
              <stop offset="1" stop-color="#baa6ff" stop-opacity=".05" />
            </linearGradient>
            <pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#9d8fe6" opacity=".5" />
            </pattern>
            <filter id="shadow" x="-50%" y="-50%" width="200%" height="220%">
              <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#39258b" flood-opacity=".19" />
            </filter>
          </defs>
          <circle cx="244" cy="190" r="168" stroke="#b6a9f8" stroke-opacity=".52" />
          <circle cx="244" cy="190" r="148" stroke="#c2b3fa" stroke-opacity=".58" stroke-dasharray="4 7" />
          <circle cx="244" cy="190" r="119" fill="#ddd4ff" opacity=".6" />
          <rect x="17" y="93" width="115" height="120" fill="url(#dots)" />
          <rect x="329" y="165" width="120" height="154" fill="url(#dots)" />
          <g filter="url(#shadow)">
            <g transform="rotate(12 255 165)">
              <rect x="135" y="57" width="251" height="204" rx="24" fill="url(#panel)" />
              <rect x="156" y="81" width="91" height="9" rx="4.5" fill="#e3dbff" />
              <rect x="156" y="99" width="59" height="6" rx="3" fill="#b19aff" />
              <circle cx="350" cy="91" r="13" stroke="#fff" stroke-width="6" opacity=".6" />
            </g>
            <g transform="rotate(-7 209 206)">
              <rect
                x="68"
                y="112"
                width="268"
                height="191"
                rx="23"
                fill="url(#front)"
                stroke="white"
                stroke-width="2"
              />
              <g stroke="#ded9f5" stroke-dasharray="4 4"><path d="M92 191H313M92 229H313M92 267H313" /></g>
              <rect x="94" y="138" width="44" height="8" rx="4" fill="#a398c7" />
              <rect x="94" y="154" width="80" height="12" rx="6" fill="#302551" />
              <rect x="249" y="138" width="58" height="22" rx="11" fill="#e3dfff" />
              <path
                d="M261 151l6-5 5 4 8-7m-5 0h5v5"
                stroke="#7551e4"
                stroke-width="2"
                stroke-linejoin="round"
              />
              <path d="M286 149h10" stroke="#a698ec" stroke-width="3" stroke-linecap="round" />
              <path
                d="M94 252C112 250 120 220 135 223S155 247 176 234S205 189 222 202S241 221 255 209S277 176 307 178V273H94Z"
                fill="url(#fill)"
              />
              <path
                d="M94 252C112 250 120 220 135 223S155 247 176 234S205 189 222 202S241 221 255 209S277 176 307 178"
                stroke="#7145e8"
                stroke-width="4.5"
                stroke-linecap="round"
              />
              <circle cx="307" cy="178" r="10" fill="#dcd1ff" />
              <circle cx="307" cy="178" r="5" fill="#7244df" />
            </g>
          </g>
          <g filter="url(#shadow)">
            <circle cx="337" cy="276" r="44" fill="white" />
            <circle cx="337" cy="276" r="35" fill="#1baf93" />
            <path
              d="m321 276 11 11 21-24"
              stroke="#fff"
              stroke-width="7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </g>
          <path
            d="M88 57v28m-14-14h28M399 109v18m-9-9h18"
            stroke="#9c7efd"
            stroke-width="4.5"
            stroke-linecap="round"
          />
          <circle cx="109" cy="331" r="6" fill="#a890ff" />
          <circle cx="320" cy="40" r="4" fill="#7c60e7" />
        </svg>
      </div>
      <div class="choices">
        <div v-if="draft" class="between wrap calcbox span">
          <span>{{ tr('Du har et utkast i denne nettleseren.') }}</span><button @click="restore">
            {{ tr('Gjenopprett utkast') }}
          </button>
        </div>
        <div class="bad between span" role="alert" v-if="error && !modal">
          {{ error }}<button class="icon" :aria-label="tr('Lukk')" @click="error = ''"><X /></button>
        </div>
        <button
          class="choice primary"
          :class="{ dragging }"
          @dragenter.prevent="dragging = true"
          @dragleave="dragging = false"
          :aria-label="tr('Fortsett der du slapp')"
          aria-describedby="open-text"
          @click="$emit('open')"
        >
          <span class="tile"><FolderOpen /></span
          ><span
            ><strong>{{ tr('Fortsett der du slapp') }}</strong
            ><small id="open-text">{{
              tr('Har du brukt ACN Skatt før? Velg den lagrede JSON-filen din eller slipp den her.')
            }}</small></span
          ><span class="start-action">{{ tr('Åpne fil') }} <ArrowRight /></span>
        </button>
        <button
          class="choice"
          :aria-label="tr('Start tom portefølje')"
          aria-describedby="empty-text"
          @click="reset()"
        >
          <span class="tile"><FilePlus2 /></span
          ><span
            ><strong>{{ tr('Start tom portefølje') }}</strong
            ><small id="empty-text">{{
              tr('Registrer ett kjøp eller flere ESPP-kjøp samtidig.')
            }}</small></span
          ><ArrowRight />
        </button>
        <button
          class="choice demo"
          :aria-label="tr('Utforsk demo')"
          aria-describedby="demo-text"
          aria-haspopup="dialog"
          @click="modal = 'demo'"
        >
          <span class="tile"><Play /></span
          ><span
            ><strong>{{ tr('Utforsk demo') }}</strong
            ><small id="demo-text">{{
              tr('Prøv appen med én av to eksempelporteføljer. Ingenting lagres.')
            }}</small></span
          ><ArrowRight />
        </button>
        <button
          class="choice"
          :aria-label="tr('Tidligere kalkulator')"
          aria-describedby="excel-text"
          @click="modal = 'excel'"
        >
          <span class="tile mint"><FileSpreadsheet /></span
          ><span
            ><strong>{{ tr('Tidligere kalkulator') }}</strong
            ><small id="excel-text">{{
              tr('Hent kjøp fra «Transjer» i den tidligere skjermingskalkulatoren i Excel.')
            }}</small></span
          ><ArrowRight />
        </button>
        <button
          class="choice"
          :aria-label="tr('Excel eller CSV')"
          aria-describedby="simple-text"
          @click="modal = 'table'"
        >
          <span class="tile mint"><Table2 /></span
          ><span
            ><strong>{{ tr('Excel eller CSV') }}</strong>
            <small id="simple-text">{{
              tr('Importer en enkel liste med dato og antall aksjer i to kolonner.')
            }}</small></span
          ><ArrowRight />
        </button>
      </div>
      <div class="privacy">
        <ShieldCheck /><span>{{
          tr(
            'Alt beregnes i nettleseren din. Ingen porteføljedata sendes til en server. Du lagrer selv porteføljen i en JSON-fil som du åpner igjen neste gang.',
          )
        }}</span>
      </div>
      <div class="entry-footer">
        <Creator /><Disclaimer />
        <div class="footer-tools"><Version /><Language /></div>
      </div>
    </section>
  </main>
  <Dialog v-if="modal === 'demo'" :title="tr('Velg demo')" @dismiss="close">
    <div class="stack">
      <button class="demo-option" data-demo="simple" @click="reset('simple')">
        <DemoChart />
        <span>
          <strong>{{ tr('Enkel portefølje') }}</strong>
          <small>{{
            tr(
              'ESPP-kjøp hver vår og høst i fem år, ett salg og V2A fra 2024. Skjermingen dekker hele utbyttet.',
            )
          }}</small>
        </span>
        <ArrowRight />
      </button>
      <button class="demo-option" data-demo="full" @click="reset('full')">
        <DemoChart full />
        <span>
          <strong>{{ tr('Sammensatt portefølje') }}</strong>
          <small>{{
            tr(
              'ESPP-kjøp fra 2012, VEIP-kjøp og mottatte RSU-aksjer fra 2020. Se hvordan flere salg, to banker og V2A påvirker skatten.',
            )
          }}</small>
        </span>
        <ArrowRight />
      </button>
      <small>{{ tr('Begge bruker syntetiske tall. Ingenting lagres.') }}</small>
    </div>
  </Dialog>
</template>
