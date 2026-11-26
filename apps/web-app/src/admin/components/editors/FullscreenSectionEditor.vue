<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Dialog, Message } from 'primevue';

defineProps<{
  label: string;
  addLabel?: string;
  saveLabel?: string;
  saving: boolean;
  error?: string;
}>();
const emit = defineEmits<{ save: []; add: [] }>();
const { t } = useI18n();
const visible = ref(false);
const editorTarget = ref<HTMLElement | null>(null);
</script>

<template>
  <div>
    <Button :label="label" icon="pi pi-pencil" class="mb-3" @click="visible = true" />
    <Dialog
      v-model:visible="visible"
      modal
      block-scroll
      :close-button-props="{ severity: 'danger', text: false, rounded: true, class: 'document-danger-button' }"
      :header="label"
      :draggable="false"
      :closable="!saving"
      :close-on-escape="!saving"
      :style="{ width: '100vw', height: '100dvh', maxHeight: '100dvh', margin: '0', borderRadius: '0' }"
      :pt="{ content: { class: 'flex-1 min-h-0 overflow-y-auto overscroll-contain' } }"
    >
      <Message v-if="error" severity="error" class="mb-3">{{ error }}</Message>
      <Button v-if="addLabel" :label="addLabel" icon="pi pi-plus" class="mb-3" :disabled="saving" @click="emit('add')" />
      <div ref="editorTarget" />
      <template #footer>
        <Button :label="t('editor_close')" severity="secondary" :disabled="saving" @click="visible = false" />
        <Button :label="saveLabel ?? t('master_data_save_declaration')" icon="pi pi-save" :loading="saving" @click="emit('save')" />
      </template>
    </Dialog>
    <div v-if="!visible"><slot name="preview" /></div>
    <Teleport v-if="visible" :to="editorTarget ?? 'body'" :disabled="!visible || !editorTarget">
      <div class="section-editor-fields"><slot :fullscreen="visible" /></div>
    </Teleport>
  </div>
</template>
