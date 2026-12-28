<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string[]
    placeholder?: string
    inputId?: string
    maxLength?: number
  }>(),
  {
    placeholder: 'Ajoutez une valeur puis appuyez sur Entrée',
    maxLength: 100,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const draft = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, props.maxLength)
}

function addTokens(tokens: string[]) {
  const next = [...props.modelValue]
  const known = new Set(next.map((item) => item.toLowerCase()))

  for (const token of tokens) {
    const value = normalize(token)
    if (!value) continue
    const key = value.toLowerCase()
    if (known.has(key)) continue
    known.add(key)
    next.push(value)
  }

  if (next.length !== props.modelValue.length) {
    emit('update:modelValue', next)
  }
}

function commitDraft() {
  if (draft.value.trim()) {
    addTokens([draft.value])
  }
  draft.value = ''
}

function onInput() {
  if (!/[,\n;]/.test(draft.value)) return
  const parts = draft.value.split(/[,\n;]+/)
  const trailing = parts.pop() ?? ''
  addTokens(parts)
  draft.value = trailing
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault()
    commitDraft()
    return
  }
  if (event.key === 'Backspace' && !draft.value && props.modelValue.length > 0) {
    event.preventDefault()
    removeAt(props.modelValue.length - 1)
  }
}

function removeAt(index: number) {
  const next = [...props.modelValue]
  next.splice(index, 1)
  emit('update:modelValue', next)
}

function focusInput() {
  inputRef.value?.focus()
}
</script>

<template>
  <div class="tag-input" @click="focusInput">
    <ul v-if="modelValue.length > 0" class="tag-list">
      <li v-for="(tag, index) in modelValue" :key="tag.toLowerCase()" class="tag">
        <span>{{ tag }}</span>
        <button
          class="tag-remove"
          type="button"
          :aria-label="`Retirer ${tag}`"
          @click.stop="removeAt(index)"
        >
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
            <path
              d="m4 4 8 8M12 4l-8 8"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </li>
    </ul>
    <input
      :id="inputId"
      ref="inputRef"
      v-model="draft"
      class="tag-input-field"
      type="text"
      :placeholder="modelValue.length > 0 ? 'Ajouter...' : placeholder"
      :aria-label="inputId ? undefined : placeholder"
      @input="onInput"
      @keydown="onKeydown"
      @blur="commitDraft"
    />
  </div>
</template>

<style scoped>
.tag-input {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 42px;
  padding: 6px 8px;
  border: 1px solid #d2d5d9;
  border-radius: 9px;
  background: var(--jr-white);
  cursor: text;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}
.tag-input:focus-within {
  border-color: var(--jr-deep);
  box-shadow: 0 0 0 3px rgba(17, 19, 21, 0.08);
}
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  padding: 0 5px 0 10px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  background: var(--jr-mist);
  color: var(--jr-deep);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.4;
}
.tag-remove {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--jr-text-secondary);
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}
.tag-remove:hover {
  background: #e1e3e5;
  color: var(--jr-deep);
}
.tag-remove:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 1px;
}
.tag-input-field {
  flex: 1 1 140px;
  min-width: 120px;
  min-height: 28px;
  padding: 0 4px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--jr-deep);
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
}
.tag-input-field::placeholder {
  color: #8a8f95;
}
</style>
