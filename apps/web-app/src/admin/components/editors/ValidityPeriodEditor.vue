<script setup lang="ts">
import { DatePicker } from "primevue";

defineProps<{
  validFrom: Date;
  validTo: Date | null;
}>();

const emit = defineEmits<{
  "update:validFrom": [value: Date];
  "update:validTo": [value: Date | null];
}>();

function updateValidFrom(
  value: Date | Date[] | (Date | null)[] | null | undefined
) {
  if (value instanceof Date) {
    emit("update:validFrom", value);
  }
}

function updateValidTo(
  value: Date | Date[] | (Date | null)[] | null | undefined
) {
  emit("update:validTo", value instanceof Date ? value : null);
}
</script>

<template>
  <div class="flex w-full flex-col gap-4 lg:flex-row lg:items-end">
    <label class="grid gap-2">
      <span>{{ $t("master_data_valid_from") }}</span>
      <DatePicker
        :model-value="validFrom"
        date-format="yy. mm. dd."
        show-time
        hour-format="24"
        show-icon
        @update:model-value="updateValidFrom"
      />
    </label>
    <label class="grid gap-2">
      <span>{{ $t("master_data_valid_to") }}</span>
      <DatePicker
        :model-value="validTo"
        date-format="yy. mm. dd."
        show-time
        hour-format="24"
        show-icon
        @update:model-value="updateValidTo"
      />
    </label>
    <div v-if="$slots.actions" class="flex justify-end lg:ml-auto lg:shrink-0"><slot name="actions" /></div>
  </div>
</template>
