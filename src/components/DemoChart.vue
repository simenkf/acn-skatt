<script setup lang="ts">
defineProps<{ full?: boolean }>()
</script>

<template>
  <svg class="demo-chart" viewBox="0 0 104 104" aria-hidden="true">
    <circle cx="52" cy="52" r="46" :fill="full ? 'var(--pale)' : 'var(--mint)'" />
    <g v-if="full">
      <rect
        x="24"
        y="14"
        width="70"
        height="55"
        rx="9"
        fill="var(--primary)"
        transform="rotate(12 59 42)"
      />
      <rect x="17" y="21" width="72" height="55" rx="9" fill="var(--teal)" transform="rotate(4 53 48)" />
    </g>
    <g :transform="full ? 'translate(8 28) rotate(-8 37 29)' : 'translate(15 23) rotate(-6 37 29)'">
      <rect y="4" width="74" height="58" rx="10" fill="var(--purple)" opacity=".14" />
      <rect width="74" height="58" rx="10" fill="var(--card)" stroke="var(--border)" stroke-width="1.5" />
      <path
        d="M10 10H25M10 16H19"
        stroke="var(--muted)"
        stroke-width="3"
        stroke-linecap="round"
        opacity=".55"
      />
      <path d="M9 26H65M9 38H65M9 50H65" stroke="var(--border)" stroke-dasharray="3 2" />
      <g v-if="full" stroke="var(--teal)" stroke-width="6" stroke-linecap="round">
        <path d="M13 47V44M23 47V38M33 47V41M43 47V31M53 47V34M63 47V25" />
      </g>
      <path v-else d="M9 44L25 30L38 37L63 16V50H9Z" fill="var(--purple)" opacity=".14" />
      <path
        :d="full ? 'M9 35L22 24L32 30L44 17L52 22L63 11' : 'M9 44L25 30L38 37L63 16'"
        fill="none"
        stroke="var(--purple)"
        stroke-width="3.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
      <circle
        cx="63"
        :cy="full ? 11 : 16"
        r="5"
        fill="var(--purple)"
        stroke="var(--pale)"
        stroke-width="2"
      />
    </g>
    <g v-if="full" transform="translate(80 75)">
      <circle r="19" fill="var(--card)" stroke="var(--border)" />
      <circle r="15" fill="var(--purple)" />
      <path d="M0 0V-15A15 15 0 0 1 15 0Z" fill="var(--teal)" stroke="var(--card)" stroke-width="2" />
      <path d="M0 0H15A15 15 0 0 1 8 12.7Z" fill="var(--pale)" />
    </g>
  </svg>
</template>
