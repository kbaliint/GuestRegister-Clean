<script setup lang="ts">
import { useI18n } from 'vue-i18n';
export interface PreviewText {
  hu: string;
  en: string;
}
defineProps<{ items: PreviewText[] }>();
const { t } = useI18n();
</script>

<template>
  <div class="grid gap-4">
    <div v-for="(item, index) in items" :key="index" class="grid min-w-0 gap-4 md:grid-cols-2">
      <div class="min-w-0">
        <div v-if="index === 0" class="mb-2 text-sm opacity-70">{{ t('master_data_hungarian_text') }}</div>
        <p class="whitespace-pre-wrap break-words">{{ item.hu || '—' }}</p>
      </div>
      <div class="min-w-0">
        <div v-if="index === 0" class="mb-2 text-sm opacity-70">{{ t('master_data_english_text') }}</div>
        <p class="whitespace-pre-wrap break-words">{{ item.en || '—' }}</p>
      </div>
    </div>
  </div>
</template>
