<script setup lang="ts">
import { useToast } from "primevue/usetoast";
const toast = useToast();
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { HTTPError } from "ky";
import Button from "primevue/button";
import Message from "primevue/message";

import DeclarationList from "./DeclarationList.vue";
import type { DeclarationPoint } from "../types/declaration-point";
import type { PrivacyNoticeRecord } from "../types/privacy-notice";
import { privacyNoticeEn } from "../content/privacy-notice.en";
import { privacyNoticeHu } from "../content/privacy-notice.hu";
import { api } from "../../shared/utils/api";

const { t } = useI18n();

const props = defineProps<{
  guestVisitId: number;
  alreadyCompleted: boolean;
}>();

const emit = defineEmits<{
  completed: [];
  back: [];
  cancel: [];
}>();

const declarationPoints = ref<DeclarationPoint[]>([]);
const noticeContentHu = ref(structuredClone(privacyNoticeHu));
const noticeContentEn = ref(structuredClone(privacyNoticeEn));
const acceptedIds = ref<number[]>([]);
const noticeAccepted = ref(false);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref("");

const allAccepted = computed(() => {
  return (
    noticeAccepted.value &&
    acceptedIds.value.length === declarationPoints.value.length
  );
});

async function loadDeclarationPoints() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const [points, notice] = await Promise.all([
      api.get("declaration-points").json<DeclarationPoint[]>(),
      api
        .get("privacy-notices/active")
        .json<PrivacyNoticeRecord>()
        .catch(() => null),
    ]);

    declarationPoints.value = points;
    if (notice) {
      noticeContentHu.value = notice.contentHu;
      noticeContentEn.value = notice.contentEn;
    }

    if (props.alreadyCompleted) {
      noticeAccepted.value = true;
      acceptedIds.value = declarationPoints.value.map(
        (declarationPoint) => declarationPoint.id,
      );
    }
  } catch {
    errorMessage.value = t("porta_load_declarations_error");
  } finally {
    loading.value = false;
  }
}

async function submitDeclarations() {
  if (!allAccepted.value) {
    errorMessage.value = t("porta_accept_all_error");
    return;
  }

  if (props.alreadyCompleted) {
    emit("completed");
    return;
  }

  saving.value = true;
  errorMessage.value = "";

  try {
    await api.post(`guest-visits/${props.guestVisitId}/declarations`, {
      json: {
        declarationPointIds: acceptedIds.value,
        privacyNoticeAccepted: true,
      },
    });

    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('toast_declarations_saved'), life: 4000 });
    emit("completed");
  } catch (error) {
    if (error instanceof HTTPError) {
      const response = (error.data ?? {}) as { message?: string | string[] };

      errorMessage.value = Array.isArray(response.message)
        ? response.message.join(" ")
        : (response.message ?? t("porta_save_declarations_error"));
    } else {
      errorMessage.value = t("porta_server_error");
    }
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  void loadDeclarationPoints();
});
</script>

<template>
  <section class="declaration-step">
    <DeclarationList
      v-model="acceptedIds"
      v-model:notice-accepted="noticeAccepted"
      :declaration-points="declarationPoints"
      :privacy-notice-hu="noticeContentHu"
      :privacy-notice-en="noticeContentEn"
      :loading="loading"
    >
      <template #workflow>
        <slot name="workflow" />
      </template>

      <template #footer>
        <Message v-if="errorMessage" severity="error" class="mb-4">
          {{ errorMessage }}
        </Message>

        <div
          class="flex flex-col gap-3 border-t border-surface-200 pt-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              :label="t('porta_back_to_data')"
              icon="pi pi-arrow-left"
              severity="contrast"
              outlined
              @click="emit('back')"
            />

            <Button
              type="button"
              :label="t('porta_cancel_registration')"
              icon="pi pi-times"
              severity="danger"
              outlined
              @click="emit('cancel')"
            />
          </div>

          <Button
            type="button"
            :label="t('porta_continue_signature')"
            icon="pi pi-arrow-right"
            icon-pos="right"
            :disabled="!allAccepted"
            :loading="saving"
            @click="submitDeclarations"
          />
        </div>
      </template>
    </DeclarationList>
  </section>
</template>
