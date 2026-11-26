<script setup lang="ts">
import { isDemo } from "../../shared/demo";
import { useToast } from "primevue/usetoast";
import Divider from "primevue/divider";
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { HTTPError, TimeoutError } from "ky";
import Button from "primevue/button";
import Card from "primevue/card";
import Message from "primevue/message";

import SignaturePad from "./SignaturePad.vue";
import { api } from "../../shared/utils/api";
import { pdfAuthHeaders } from "../../shared/utils/pdf-api";

interface SignaturePadExposed {
  getSignature(): string | null;
}

const { t } = useI18n();
const toast = useToast();

const props = defineProps<{
  guestVisitId: number;
  cardNumber: string;
}>();

const emit = defineEmits<{
  completed: [];
  back: [];
  cancel: [];
}>();

const signaturePad = ref<SignaturePadExposed | null>(null);
const saving = ref(false);
const errorMessage = ref("");

async function submitSignature() {
  if (saving.value) return;
  errorMessage.value = "";
  if (!isDemo && !/^[0-9]{4}$/.test(props.cardNumber)) {
    errorMessage.value = t('porta_card_number_hint');
    return;
  }
  const signature = signaturePad.value?.getSignature();

  if (!signature) {
    errorMessage.value = t("porta_signature_required");
    return;
  }

  saving.value = true;

  try {
    await api.patch(`guest-visits/${props.guestVisitId}/signature`, {
      timeout: 150_000,
      retry: 0,
      headers: await pdfAuthHeaders(),
      json: { signature, ...(!isDemo ? { cardNumber: props.cardNumber } : {}) },
    });
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('porta_registration_success'), life: 4000 });
    emit("completed");
  } catch (error) {
    if (error instanceof HTTPError) {
      const response = error.data as { message?: string | string[] } | undefined;
      errorMessage.value = Array.isArray(response?.message)
        ? response.message.join(' ')
        : response?.message ?? `${t('porta_save_signature_error')} (HTTP ${error.response.status})`;
    } else if (error instanceof TimeoutError) {
      errorMessage.value = t(isDemo ? 'porta_server_error' : 'porta_sis_timeout');
    } else {
      errorMessage.value = t("porta_server_error");
    }
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section>
    <Card class="w-full shadow-lg">
      <template #title>
        <div
          v-if="$slots.workflow"
          class="mb-4"
        >
          <slot name="workflow" />
          <Divider />
        </div>

        <h2 class="mx-auto w-full max-w-6xl text-2xl font-semibold">
          {{ t("porta_signature") }}
        </h2>
      </template>
      <template #subtitle>
        <div class="mx-auto w-full max-w-6xl">
          {{ t("porta_signature_description") }}
        </div>
      </template>
      <template #content>
        <div class="mx-auto w-full max-w-6xl">
        <SignaturePad ref="signaturePad" />
        <Message v-if="saving && !isDemo" severity="info" class="mt-4" role="status">{{ t('porta_sis_saving') }}</Message>

        <Message v-if="errorMessage" severity="error" class="mt-4" role="alert">
          {{ errorMessage }}
        </Message>

        <div
          class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex flex-col gap-2 sm:flex-row">
            <Button
              :label="t('porta_back')"
              icon="pi pi-arrow-left"
              severity="secondary"
              :disabled="saving"
              @click="emit('back')"
            />
            <Button
              :label="t('porta_cancel')"
              icon="pi pi-times"
              severity="danger"
              outlined
              :disabled="saving"
              @click="emit('cancel')"
            />
          </div>

          <Button
            :label="t('porta_finish_registration')"
            icon="pi pi-check"
            :loading="saving"
            @click="submitSignature"
          />
        </div>
        </div>
      </template>
    </Card>
  </section>
</template>
