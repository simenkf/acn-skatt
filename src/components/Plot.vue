<script setup lang="ts">
import { tr } from '../lib/i18n'
import { ref, computed, useId, watch } from 'vue'
import { fmt } from '../lib/model'
import { scaleStep } from '../lib/chart'
type Point = { label: string; short?: string; v: number; parts?: readonly [number, number] }
const props = defineProps<{
  points: Point[]
  series?: [string, string]
  suffix?: string
  bars?: boolean
  totalLabel?: string
  unsplitLabel?: string
}>()
const id = 'chart-' + useId()
const focus = ref<number>()
watch(
  () => props.points,
  () => (focus.value = undefined),
)
const length = computed(() => props.points.length)
const step = computed(() =>
  scaleStep(Math.max(0, ...props.points.map((p) => p.v)), props.suffix === tr('aksjer')),
)
const max = computed(() => step.value * 3)
const x = (i: number) =>
  length.value === 1 ? 50 : props.bars ? ((i + 0.5) * 100) / length.value : (100 * i) / (length.value - 1)
const y = (v: number) => 100 - (100 * v) / max.value
const line = computed(() => props.points.map((p, i) => (i ? 'L' : 'M') + x(i) + ',' + y(p.v)).join(' '))
const cur = computed(() => (focus.value === undefined ? undefined : props.points[focus.value]))
function describe(p: Point, separator = ' ') {
  const amount = (v: number) =>
    fmt(v, props.suffix === 'USD' ? 3 : 2, 0) + (props.suffix ? ' ' + props.suffix : '')
  const series = props.series
  if (p.parts && series) {
    const rows = p.parts.map((v, i) => `${series[i]}: ${amount(v)}`)
    if (props.totalLabel) rows.unshift(`${props.totalLabel}: ${amount(p.v)}`)
    return [p.label, ...rows].join('\n')
  }
  if (series && props.unsplitLabel) return [p.label, `${props.unsplitLabel}: ${amount(p.v)}`].join('\n')
  return p.label + separator + amount(p.v)
}
function move(e: PointerEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const ratio = (e.clientX - r.left) / r.width
  focus.value = Math.max(
    0,
    Math.min(
      length.value - 1,
      props.bars ? Math.floor(ratio * length.value) : Math.round(ratio * (length.value - 1)),
    ),
  )
}
</script>
<template>
  <div class="plot" v-if="length">
    <div class="scale">
      <span v-for="i in 4" :key="i">{{ fmt(step * (4 - i), 3, 0) }}</span>
    </div>
    <div
      class="chart"
      @pointermove="move"
      @pointerleave="focus = undefined"
      @pointerdown="move"
      @blur="focus = undefined"
      tabindex="0"
      role="img"
      :aria-label="points.map((p) => describe(p)).join(', ')"
      @keydown.left.prevent="focus = Math.max(0, (focus ?? length) - 1)"
      @keydown.right.prevent="focus = Math.min(length - 1, (focus ?? -1) + 1)"
    >
      <svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient :id="id" x1="0" x2="0" y1="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".24" />
            <stop offset="1" stop-color="currentColor" stop-opacity=".02" />
          </linearGradient>
        </defs>
        <path
          v-for="i in 4"
          :key="i"
          :d="'M0 ' + ((i - 1) * 100) / 3 + ' h100'"
          stroke="var(--border)"
          stroke-dasharray="3 4"
          fill="none"
          vector-effect="non-scaling-stroke"
        />
        <template v-if="bars">
          <g v-for="(p, i) in points" :key="i" :opacity="focus === undefined || focus === i ? 1 : 0.55">
            <rect
              v-for="(value, j) in p.parts ?? [p.v]"
              :key="j"
              :x="x(i) - 26 / length"
              :y="y(j ? p.v : value)"
              :width="52 / length"
              :height="100 - y(value)"
              :fill="series && !p.parts ? 'var(--muted)' : j ? 'var(--teal)' : 'currentColor'"
              :rx="p.parts ? 0 : 0.9"
            />
          </g>
        </template>
        <template v-else>
          <path :d="line + ' L' + x(length - 1) + ',100 L' + x(0) + ',100 Z'" :fill="'url(#' + id + ')'" />
          <path
            :d="line"
            fill="none"
            stroke="currentColor"
            stroke-linejoin="round"
            stroke-width="3"
            vector-effect="non-scaling-stroke"
          />
        </template>
      </svg>
      <template v-for="(p, i) in points" :key="i">
        <span
          class="point"
          v-if="!bars && (length < 16 || i === length - 1 || i === focus)"
          :style="{ left: x(i) + '%', top: y(p.v) + '%' }"
        ></span>
        <span
          class="tick"
          v-if="
            i === length - 1 ||
            (i % Math.ceil(length / 6) === 0 && (length < 7 || i < length - 1 - Math.floor(length / 12)))
          "
          :style="{ left: x(i) + '%' }"
          >{{ p.short ?? p.label }}</span
        >
      </template>
      <div
        v-if="cur && focus !== undefined"
        class="tip"
        :class="{ breakdown: series }"
        :style="{ left: series ? '50%' : 'clamp(4rem,' + x(focus) + '%,100% - 4rem)' }"
      >
        {{ describe(cur, ' · ') }}
      </div>
    </div>
  </div>
  <p v-else class="note">{{ tr('Ingen observasjoner i denne perioden.') }}</p>
  <div v-if="series && length" class="plot-legend flex wrap">
    <span v-for="name in series" :key="name" class="flex"><span class="dot" />{{ name }}</span>
    <span v-if="unsplitLabel && points.some((p) => !p.parts)" class="flex"
      ><span class="dot" style="background: var(--muted)" />{{ unsplitLabel }}</span
    >
  </div>
</template>
