<script setup lang="ts">
import { tr } from '../lib/i18n'
import { ref, computed, useId, watch } from 'vue'
import { fmt } from '../lib/model'
const props = defineProps<{
  points: { label: string; short?: string; v: number }[]
  suffix?: string
  bars?: boolean
  teal?: boolean
}>()
const id = 'chart-' + useId()
const focus = ref<number>()
watch(
  () => props.points,
  () => (focus.value = undefined),
)
const length = computed(() => props.points.length)
// Keep the three vertical intervals equal even for small portfolios.
const step = computed(() => {
  const peak = Math.max(0, ...props.points.map((p) => p.v))
  if (!peak) return 1
  const target = (peak * 1.03) / 3
  const magnitude = 10 ** Math.floor(Math.log10(target))
  const unit =
    [1, 1.2, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10].find((m) => m * magnitude >= target) ?? 10
  return props.suffix === tr('aksjer') ? Math.ceil(unit * magnitude) : unit * magnitude
})
const max = computed(() => step.value * 3)
const x = (i: number) =>
  length.value === 1 ? 50 : props.bars ? ((i + 0.5) * 100) / length.value : (100 * i) / (length.value - 1)
const y = (v: number) => 100 - (100 * v) / max.value
const line = computed(() => props.points.map((p, i) => (i ? 'L' : 'M') + x(i) + ',' + y(p.v)).join(' '))
const cur = computed(() => (focus.value === undefined ? undefined : props.points[focus.value]))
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
  <div class="plot" :class="{ teal }" v-if="length">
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
      :aria-label="
        points
          .map((p) => p.label + ' ' + fmt(p.v, suffix === 'USD' ? 3 : 2, 0) + (suffix ? ' ' + suffix : ''))
          .join(', ')
      "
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
          <rect
            v-for="(p, i) in points"
            :key="i"
            :x="x(i) - 26 / length"
            :y="y(p.v)"
            :width="52 / length"
            :height="100 - y(p.v)"
            fill="currentColor"
            :opacity="focus === undefined || focus === i ? 1 : 0.55"
            rx=".9"
          />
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
        :style="{ left: 'clamp(4rem,' + x(focus) + '%,100% - 4rem)' }"
      >
        {{ cur.label }} · {{ fmt(cur.v, suffix === 'USD' ? 3 : 2, 0) }} {{ suffix }}
      </div>
    </div>
  </div>
  <p v-else class="note">{{ tr('Ingen observasjoner i denne perioden.') }}</p>
</template>
