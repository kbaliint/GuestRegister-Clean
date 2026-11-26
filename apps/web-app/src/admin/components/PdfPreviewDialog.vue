<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Dialog, Message } from 'primevue';
import PdfStep from '../../porta/components/PdfStep.vue';
import type { PdfData, PdfPoint } from '../../porta/types/pdf-data';

type EditorPoint = Omit<PdfPoint, 'id'> & { id: number | null };
const props = defineProps<{ points: EditorPoint[] }>();
const visible = defineModel<boolean>('visible', { required: true });
const { t } = useI18n();
const error = ref(false);
const preview = ref<PdfData | null>(null);

function generate() {
  error.value = false;
  try {
    const at = new Date();
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 80;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.font = 'italic 28px sans-serif';
    context.fillText('MINTA / SAMPLE', 10, 48);
    preview.value = {
    sysApiID: null,
      id: 0,
      lastName: 'Teszt',
      firstName: 'Minta',
      companyName: 'Minta Kft.',
      arrivalAt: at.toISOString(),
      departureAt: new Date(at.getTime() + 3600000).toISOString(),
      requiresNda: true,
      includeExternalWorkerDirections: true,
      signature: canvas.toDataURL('image/png'),
      signedAt: at.toISOString(),
      visitPurpose: { nameHu: 'Minta látogatás', nameEn: 'Sample visit' },
      hostDepartment: { nameHu: 'Minta fogadó osztály', nameEn: 'Sample host department' },
      pdfPoints: props.points.map((point, index) => ({ ...point, id: point.id ?? -(index + 1) })),
    };
  } catch {
    error.value = true;
  }
}
onMounted(generate);
</script>

<template>
  <Dialog v-model:visible="visible" modal :header="t('master_data_preview') + ' – PDF'" class="w-full max-w-6xl">
    <Message severity="info" class="mb-4">{{ t('master_data_preview_pdf_note') }}</Message>
    <Message v-if="error" severity="error">
      {{ t('master_data_preview_error') }}
      <Button :label="t('pdf_retry')" text @click="generate" />
    </Message>
    <PdfStep v-if="preview" :guest-visit-id="0" :preview-data="preview" />
  </Dialog>
</template>
