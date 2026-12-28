<script setup lang="ts">
import { tr } from '../lib/i18n'
import { computed, ref, watch } from 'vue'
import type { Interval, TimelinePoint } from '../lib/timeline'
import { scaleStep } from '../lib/chart'
import { date, fmt } from '../lib/model'
const props = defineProps<{ points: TimelinePoint[]; interval: Interval; unit: 'qty' | 'nok' | 'usd' }>()
const focus = ref<number>()
watch([() => props.points, () => props.unit], () => (focus.value = undefined))
const last = computed(() => props.points.length - 1)
const cur = computed(() => props.points[focus.value ?? last.value])
const value = (p: TimelinePoint) => (props.unit === 'qty' ? p.n : (p[props.unit]?.toNumber() ?? null))
const paid = (p: TimelinePoint) =>
  props.unit === 'qty' ? null : ((props.unit === 'nok' ? p.paidNok : p.paidUsd)?.toNumber() ?? null)
const step = computed(() =>
  scaleStep(
    Math.max(0, ...props.points.flatMap((p) => [value(p) ?? 0, paid(p) ?? 0])),
    props.unit === 'qty',
  ),
)
const x = (i: number) => (last.value ? (100 * i) / last.value : 50)
const y = (v: number) => 100 - (100 * v) / (step.value * 3)
// A missing exchange rate leaves a gap instead of a line through an unknown value.
function path(read: (p: TimelinePoint) => number | null) {
  let open = false
  return props.points
    .map((p, i) => {
      const v = read(p)
      if (v === null) {
        open = false
        return ''
      }
      const command = (open ? 'L' : 'M') + x(i) + ',' + y(v)
      open = true
      return command
    })
    .join(' ')
}
const marks = computed(() =>
  props.points.flatMap((p, i) => {
    const v = value(p)
    return v !== null && (p.bought || p.sold) ? [{ i, v, sale: p.sold > 0 }] : []
  }),
)
const ticks = computed(() => {
  const days = (Date.parse(props.points[last.value].date) - Date.parse(props.points[0].date)) / 86400000
  const [part, label] =
    days > 800
      ? [4, (d: string) => d.slice(0, 4)]
      : days > 70
        ? [7, (d: string) => d.slice(5, 7) + '/' + d.slice(2, 4)]
        : [10, (d: string) => date(d).slice(0, 5)]
  const starts = props.points.flatMap((p, i) =>
    i && p.date.slice(0, part) !== props.points[i - 1].date.slice(0, part) && x(i) < 92
      ? [{ i, label: label(p.date) }]
      : [],
  )
  const every = Math.ceil(starts.length / 6)
  return [...starts.filter((_, k) => k % every === 0), { i: last.value, label: tr('Nå') }]
})
const show = (v: number | null) =>
  v === null ? '–' : fmt(v, 0) + ' ' + (props.unit === 'usd' ? 'USD' : tr('kr'))
const difference = computed(() => {
  const a = value(cur.value),
    b = paid(cur.value)
  return a === null || b === null ? null : a - b
})
function move(e: PointerEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  focus.value = Math.max(0, Math.min(last.value, Math.round(((e.clientX - r.left) / r.width) * last.value)))
}
// Lifting a finger also fires pointerleave. Keep the tapped value until the user taps elsewhere.
function leave(e: PointerEvent) {
  if (e.pointerType !== 'touch') focus.value = undefined
}
</script>
<template>
  <div v-if="cur" class="timeline">
    <div class="readout" aria-live="polite">
      <div>
        <small>{{ date(cur.date) }}</small><strong>{{ fmt(cur.n, 0) }} {{ tr('aksjer') }}</strong>
      </div>
      <template v-if="unit !== 'qty'">
        <div>
          <small><i class="key-value"></i>{{ tr('Markedsverdi') }}</small
          ><strong>{{ show(value(cur)) }}</strong>
        </div>
        <div>
          <small><i class="key-paid"></i>{{ tr('Betalt for aksjene') }}</small
          ><strong>{{ show(paid(cur)) }}</strong>
        </div>
        <div>
          <small>{{ tr('Forskjell') }}</small><strong
            :class="difference !== null && difference < 0 ? 'negative' : 'positive'"
            >{{ (difference !== null && difference > 0 ? '+' : '') + show(difference) }}</strong
          >
        </div>
      </template>
    </div>
    <div class="plot">
      <div class="scale">
        <span v-for="i in 4" :key="i">{{ fmt(step * (4 - i), 3, 0) }}</span>
      </div>
      <div
        class="chart"
        tabindex="0"
        role="img"
        :aria-label="
          tr('Utvikling over tid. Bruk piltastene for å lese verdiene.') +
          ' ' +
          date(points[0].date) +
          ' – ' +
          date(points[last].date)
        "
        @pointermove="move"
        @pointerdown="move"
        @pointerleave="leave"
        @pointercancel="focus = undefined"
        @blur="focus = undefined"
        @keydown.left.prevent="focus = Math.max(0, (focus ?? last + 1) - 1)"
        @keydown.right.prevent="focus = Math.min(last, (focus ?? -1) + 1)"
      >
        <svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">
          <path
            v-for="i in 4"
            :key="i"
            :d="'M0 ' + ((i - 1) * 100) / 3 + ' h100'"
            stroke="var(--border)"
            stroke-dasharray="3 4"
            fill="none"
            vector-effect="non-scaling-stroke"
          />
          <path v-if="unit !== 'qty'" class="paid" :d="path(paid)" vector-effect="non-scaling-stroke" />
          <path class="value" :d="path(value)" vector-effect="non-scaling-stroke" />
        </svg>
        <span v-if="focus !== undefined" class="guide" :style="{ left: x(focus) + '%' }"></span>
        <span
          v-for="m in marks"
          :key="m.i"
          class="mark"
          :class="{ sale: m.sale }"
          :style="{ left: x(m.i) + '%', top: y(m.v) + '%' }"
        ></span>
        <span
          v-if="value(cur) !== null && (focus !== undefined || !last)"
          class="point"
          :style="{ left: x(focus ?? last) + '%', top: y(value(cur)!) + '%' }"
        ></span>
        <span v-for="t in ticks" :key="t.i" class="tick" :style="{ left: x(t.i) + '%' }">{{
          t.label
        }}</span>
      </div>
    </div>
    <div class="between wrap timeline-foot">
      <small v-if="marks.length" class="flex"
        ><i class="mark"></i>{{ tr('Kjøp')
        }}<template v-if="marks.some((m) => m.sale)"
          ><i class="mark sale"></i>{{ tr('Salg') }}</template
        ></small
      >
      <small v-if="cur.bought || cur.sold"
        ><template v-if="cur.bought">+{{ cur.bought }} {{ tr('kjøpt') }}</template>
        <template v-if="cur.sold"> −{{ cur.sold }} {{ tr('solgt') }}</template>
        {{ tr('siden forrige punkt') }}</small
      ><small v-else>{{
        interval === 'day'
          ? tr('Daglige kurser')
          : interval === 'week'
            ? tr('Ukentlige kurser')
            : tr('Månedlige kurser')
      }}</small>
    </div>
  </div>
</template>
