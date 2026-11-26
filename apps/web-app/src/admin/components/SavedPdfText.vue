<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Fieldset from 'primevue/fieldset';
import ProgressSpinner from 'primevue/progressspinner';
import Message from 'primevue/message';
import Button from 'primevue/button';
import { api } from '../../shared/utils/api';
import { pdfAuthHeaders } from '../../shared/utils/pdf-api';

const props = defineProps<{ guestVisitId: number }>();
const { t } = useI18n();
const collapsed = ref(true);
const pages = ref<string[]>([]);
const loading = ref(false);
const loaded = ref(false);
const error = ref(false);
const controller = new AbortController();
let disposed = false;
let task: import('pdfjs-dist').PDFDocumentLoadingTask | undefined;

async function load() {
  if (loading.value || loaded.value || disposed) return;
  loading.value = true;
  error.value = false;
  try {
    const [pdfjs, worker, blob] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      pdfAuthHeaders().then(headers => api.get(`guest-visits/${props.guestVisitId}/pdf`, {
        headers, signal: controller.signal,
      }).blob()),
    ]);
    const data = new Uint8Array(await blob.arrayBuffer());
    if (disposed) return;
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    task = pdfjs.getDocument({ data });
    const document = await task.promise;
    const result: string[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      if (disposed) return;
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      result.push(content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim());
      page.cleanup();
    }
    if (!disposed) {
      pages.value = result;
      loaded.value = true;
    }
  } catch {
    if (!disposed) error.value = true;
  } finally {
    await task?.destroy();
    task = undefined;
    if (!disposed) loading.value = false;
  }
}

function toggle(value: boolean) {
  collapsed.value = value;
  if (!value) void load();
}

onBeforeUnmount(() => {
  disposed = true;
  controller.abort();
  void task?.destroy();
});
</script>

<template>
  <Fieldset :legend="t('admin_guests_pdf_text')" toggleable :collapsed="collapsed" @update:collapsed="toggle">
    <div :aria-busy="loading">
      <ProgressSpinner v-if="loading" class="!h-6 !w-6" />
      <Message v-else-if="error" severity="error">
        {{ t('admin_guests_pdf_text_error') }}
        <Button :label="t('pdf_retry')" text @click="load" />
      </Message>
      <template v-else-if="loaded">
        <Message v-if="!pages.some(page => page.trim())" severity="info">{{ t('admin_guests_pdf_text_empty') }}</Message>
        <div v-else class="grid gap-4">
          <section v-for="(page, index) in pages" :key="index" class="rounded-lg border border-surface-300 p-4 dark:border-surface-600">
            <h4 class="mb-2 text-sm opacity-70">{{ t('admin_guests_pdf_page', { page: index + 1 }) }}</h4>
            <p class="whitespace-pre-wrap break-words">{{ page }}</p>
          </section>
        </div>
      </template>
    </div>
  </Fieldset>
</template>
