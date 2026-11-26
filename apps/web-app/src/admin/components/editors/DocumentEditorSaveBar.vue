<script setup lang="ts">
import { Button } from "primevue";

defineProps<{
  label: string;
  loading: boolean;
  disabled?: boolean;
}>();

defineEmits<{
  save: [];
}>();
</script>

<template>
  <div
    class="flex shrink-0 justify-end border-t border-surface-200 pt-3 dark:border-surface"
  >
    <Button
      :label="label"
      icon="pi pi-save"
      :loading="loading"
      :disabled="disabled"
      @click="$emit('save')"
    />
  </div>
</template>
