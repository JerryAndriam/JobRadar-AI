<script setup lang="ts">
withDefaults(
  defineProps<{
    name: string
    size?: number
  }>(),
  { size: 18 },
)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'user'">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20c.8-3.6 3.7-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />
    </template>
    <template v-else-if="name === 'target'">
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </template>
    <template v-else-if="name === 'globe'">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path
        d="M12 3.5c2.5 2.4 3.9 5.3 3.9 8.5s-1.4 6.1-3.9 8.5M12 3.5C9.5 5.9 8.1 8.8 8.1 12s1.4 6.1 3.9 8.5"
      />
    </template>
    <template v-else-if="name === 'award'">
      <circle cx="12" cy="9" r="5" />
      <path d="m8.8 13.2-1.3 6.8 4.5-2.4 4.5 2.4-1.3-6.8" />
      <path d="m10.2 9 1.3 1.3 2.4-2.6" />
    </template>
    <template v-else-if="name === 'briefcase'">
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" />
    </template>
    <template v-else-if="name === 'graduation'">
      <path d="m2.5 9 9.5-4.5L21.5 9 12 13.5 2.5 9Z" />
      <path d="M6.5 11.2v4.3c1.2 1.5 3.1 2.4 5.5 2.4s4.3-.9 5.5-2.4v-4.3M21.5 9v5" />
    </template>
    <template v-else-if="name === 'folder'">
      <path
        d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z"
      />
    </template>
    <template v-else-if="name === 'mail'">
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </template>
    <template v-else-if="name === 'phone'">
      <path
        d="M7.2 4.5h2.6l1.3 3.5-1.9 1.4a12 12 0 0 0 5.4 5.4l1.4-1.9 3.5 1.3v2.6a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 5.2 6.7a2 2 0 0 1 2-2.2Z"
      />
    </template>
    <template v-else-if="name === 'map-pin'">
      <path d="M19 10c0 5-7 10.5-7 10.5S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.4" />
    </template>
    <template v-else-if="name === 'link'">
      <path d="m10 14 4-4" />
      <path d="M8.7 16.7 7.2 18.2a3.2 3.2 0 0 1-4.5-4.5l3.2-3.2a3.2 3.2 0 0 1 4.5 0" />
      <path d="m15.3 7.3 1.5-1.5a3.2 3.2 0 0 1 4.5 4.5l-3.2 3.2a3.2 3.2 0 0 1-4.5 0" />
    </template>
    <template v-else-if="name === 'code'">
      <path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" />
    </template>
    <template v-else-if="name === 'clock'">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </template>
    <template v-else-if="name === 'save'">
      <path d="M5 4.5h11.5L20 8v11.5H5V4.5Z" />
      <path d="M8 4.5v4.5h6.5V4.5M8 19.5v-6h8v6" />
    </template>
    <template v-else-if="name === 'plus'">
      <path d="M12 5v14M5 12h14" />
    </template>
    <template v-else-if="name === 'trash'">
      <path d="M4.5 7h15M9 7V5h6v2M7 7l.8 12h8.4L17 7M10 10.5v5M14 10.5v5" />
    </template>
    <template v-else-if="name === 'refresh'">
      <path d="M20 11a8 8 0 1 0-.8 4.2M20 5v6h-6" />
    </template>
    <template v-else-if="name === 'sparkles'">
      <path d="M12 3.5 13.6 8l4.5 1.6L13.6 11 12 15.5 10.4 11 6 9.6 10.4 8 12 3.5Z" />
      <path d="m18.5 14 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2ZM5.5 15.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z" />
    </template>
    <template v-else-if="name === 'file-text'">
      <path d="M6 3.5h8l4 4V20.5H6V3.5Z" />
      <path d="M14 3.5v4h4M9 12h6M9 15.5h6" />
    </template>
    <template v-else-if="name === 'wallet'">
      <path d="M4.5 7.5a2 2 0 0 1 2-2h11v3" />
      <rect x="4.5" y="7.5" width="15" height="11" rx="2" />
      <path d="M15.5 13h4" />
      <circle cx="15.5" cy="13" r=".8" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'upload'">
      <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M4.5 15.5v3h15v-3" />
    </template>
    <template v-else-if="name === 'download'">
      <path d="M12 4.5v11M7.5 11l4.5 4.5L16.5 11M4.5 15.5v3h15v-3" />
    </template>
    <template v-else-if="name === 'pencil'">
      <path d="m4.5 19.5 4.2-.9L19 8.3 15.7 5 5.4 15.3l-.9 4.2Z" />
      <path d="m13.7 7 3.3 3.3" />
    </template>
    <template v-else-if="name === 'star'">
      <path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.2 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.2 5.9-.8L12 3.5Z" />
    </template>
    <template v-else-if="name === 'eye'">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </template>
    <template v-else-if="name === 'arrow-left'">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </template>
    <template v-else-if="name === 'external-link'">
      <path d="M13 5h6v6M19 5l-8 8M11 7H6a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 6 19h9a1.5 1.5 0 0 0 1.5-1.5V13" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </template>
    <template v-else-if="name === 'x'">
      <path d="M6 6l12 12M18 6 6 18" />
    </template>
  </svg>
</template>
