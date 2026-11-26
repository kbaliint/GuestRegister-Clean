<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Dialog, Message } from 'primevue';
import DeclarationList from '../../porta/components/DeclarationList.vue';
import type { PrivacyNoticeContent } from '../../porta/types/privacy-notice';
import type { DeclarationPoint } from '../../porta/types/declaration-point';
import { api } from '../../shared/utils/api';

defineProps<{ contentHu: PrivacyNoticeContent; contentEn: PrivacyNoticeContent }>();
const visible = defineModel<boolean>('visible', { required: true });
const { t } = useI18n();
const points = ref<DeclarationPoint[]>([]);
const accepted = ref<number[]>([]);
const noticeAccepted = ref(false);
const loading = ref(false);
const error = ref(false);
async function load() {
  loading.value = true;
  error.value = false;
  try { points.value = await api.get('declaration-points').json<DeclarationPoint[]>(); }
  catch { error.value = true; }
  finally { loading.value = false; }
}
onMounted(load);
</script>
<template>
  <Dialog v-model:visible="visible" modal :header="t('master_data_preview')" class="w-full max-w-6xl">
    <Message severity="info" class="mb-4">{{ t('master_data_preview_note') }}</Message>
    <Message v-if="error" severity="error">
      {{ t('master_data_preview_error') }}
      <Button :label="t('pdf_retry')" text @click="load" />
    </Message>
    <DeclarationList v-else v-model="accepted" v-model:notice-accepted="noticeAccepted" :declaration-points="points" :privacy-notice-hu="contentHu" :privacy-notice-en="contentEn" :loading="loading" />
  </Dialog>
</template>
