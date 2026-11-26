<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { HTTPError } from "ky";
import {
  Button,
  Fieldset,
  Message,
  OrderList,
  ProgressSpinner,
  Textarea,
  useConfirm,
} from "primevue";

import { api } from "../../../shared/utils/api";
import { useToast } from "primevue/usetoast";
import PdfPreviewDialog from "../PdfPreviewDialog.vue";
import SectionTextPreview from "./SectionTextPreview.vue";
import FullscreenSectionEditor from "./FullscreenSectionEditor.vue";
import DocumentEditorSaveBar from "./DocumentEditorSaveBar.vue";
import ValidityPeriodEditor from "./ValidityPeriodEditor.vue";

type Usage = "PDF" | "BOTH" | "NDA";
type Section =
  | "GENERAL"
  | "VISITOR_DECLARATION"
  | "GENERAL_SAFETY"
  | "CLOTHING_HYGIENE"
  | "HEALTH_DECLARATION";

interface PdfPoint {
  id: number | null;
  orderKey: string;
  textHu: string;
  textEn: string;
  usage: Usage;
  section: Section;
  sortOrder: number;
  isRequired: boolean;
  isActive: boolean;
  isExternalWorkerDirection: boolean;
  validFrom: Date;
  validTo: Date | null;
}

const { t } = useI18n();
const confirm = useConfirm();
const toast = useToast();
const points = ref<PdfPoint[]>([]);
const previewVisible = ref(false);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref("");
let nextTemporaryOrderKey = 1;

const collapsedSections = ref<Record<string, boolean>>({
  visitorDeclaration: true,
  generalSafety: true,
  clothingHygiene: true,
  healthDeclaration: true,
  externalWorkerDirections: true,
  NDA: true,
});

const sectionOptions = computed(
  () =>
    [
      {
        label: t("master_data_section_visitor_declaration"),
        value: "VISITOR_DECLARATION",
        key: "visitorDeclaration",
        externalWorkerDirection: false,
      },
      {
        label: t("master_data_section_general_safety"),
        value: "GENERAL_SAFETY",
        key: "generalSafety",
        externalWorkerDirection: false,
      },
      {
        label: t("master_data_section_clothing_hygiene"),
        value: "CLOTHING_HYGIENE",
        key: "clothingHygiene",
        externalWorkerDirection: false,
      },
      {
        label: t("master_data_section_health"),
        value: "HEALTH_DECLARATION",
        key: "healthDeclaration",
        externalWorkerDirection: false,
      },
      {
        label: t("master_data_section_external_worker_directions"),
        value: "GENERAL_SAFETY",
        key: "externalWorkerDirections",
        externalWorkerDirection: true,
      },
    ] satisfies Array<{
      label: string;
      value: Section;
      key: string;
      externalWorkerDirection: boolean;
    }>,
);

const groupedPoints = computed(() =>
  sectionOptions.value.map((section) => ({
    ...section,
    points: points.value
      .filter(
        (point) =>
          point.usage !== "NDA" &&
          point.section === section.value &&
          point.isExternalWorkerDirection === section.externalWorkerDirection,
      )
      .sort((a, b) => a.sortOrder - b.sortOrder),
  })),
);

const ndaPoints = computed(() =>
  points.value
    .filter((point) => point.usage === "NDA")
    .sort((a, b) => a.sortOrder - b.sortOrder),
);

function reorderPoints(reorderedPoints: PdfPoint[]) {
  reorderedPoints.forEach((point, index) => {
    point.sortOrder = (index + 1) * 10;
  });
}

async function loadPoints() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await api
      .get("declaration-points/admin")
      .json<
        Array<Omit<PdfPoint, "id" | "orderKey"> & { id: number; usage: string }>
      >();
    points.value = result
      .filter((point) => ["PDF", "BOTH", "NDA"].includes(point.usage))
      .map((point) => ({
        ...point,
        orderKey: `point-${point.id}`,
        validFrom: point.validFrom ? new Date(point.validFrom) : new Date(),
        validTo: point.validTo ? new Date(point.validTo) : null,
        usage: point.usage as Usage,
        isExternalWorkerDirection: Boolean(point.isExternalWorkerDirection),
      }));
  } catch {
    errorMessage.value = t("master_data_pdf_load_error");
  } finally {
    loading.value = false;
  }
}

function addPoint(
  section: Section,
  usage: Usage = "PDF",
  isExternalWorkerDirection = false,
) {
  const highestSortOrder = points.value
    .filter(
      (point) =>
        point.section === section &&
        point.usage === usage &&
        point.isExternalWorkerDirection === isExternalWorkerDirection,
    )
    .reduce((maximum, point) => Math.max(maximum, point.sortOrder), 0);
  points.value.push({
    id: null,
    orderKey: `new-point-${nextTemporaryOrderKey++}`,
    textHu: "",
    textEn: "",
    usage,
    section,
    sortOrder: highestSortOrder + 10,
    isRequired: usage !== "NDA",
    isActive: true,
    isExternalWorkerDirection,
    validFrom: new Date(),
    validTo: null,
  });
  toast.add({ severity: 'success', summary: t('toast_success'), detail: t('editor_item_added'), life: 4000 });
}

function confirmRemove(point: PdfPoint) {
  if (point.id === null) {
    points.value.splice(points.value.indexOf(point), 1);
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('editor_unsaved_item_removed'), life: 4000 });
    return;
  }
  confirm.require({
    header: t("master_data_pdf_delete_title"),
    message: t("master_data_pdf_delete_confirmation"),
    icon: "pi pi-exclamation-triangle",
    rejectLabel: t("master_data_cancel"),
    rejectClass: "p-button-secondary",
    acceptLabel: t("master_data_delete"),
    acceptClass: "p-button-danger document-danger-button",
    accept: () => removePoint(point),
  });
}

async function removePoint(point: PdfPoint) {
  if (point.id === null) return;
  try {
    await api.delete(`declaration-points/${point.id}`);
    points.value.splice(points.value.indexOf(point), 1);
    toast.add({
      severity: "success",
      summary: t("master_data_removed_summary"),
      detail: t("master_data_pdf_delete_success"),
      life: 3000,
    });
  } catch {
    errorMessage.value = t("master_data_pdf_delete_error");
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  }
}

async function savePoints() {
  if (
    points.value.some(
      (point) =>
        !point.textHu.trim() ||
        !point.textEn.trim() ||
        !point.validFrom ||
        (point.validTo !== null && point.validTo <= point.validFrom),
    )
  ) {
    errorMessage.value = t("master_data_pdf_required_error");
    return;
  }
  saving.value = true;
  errorMessage.value = "";
  try {
    await Promise.all(
      points.value.map((point) => {
        const payload = {
          textHu: point.textHu,
          textEn: point.textEn,
          usage: point.usage,
          section: point.section,
          sortOrder: point.sortOrder,
          isRequired: point.isRequired,
          isActive: point.isActive,
          isExternalWorkerDirection: point.isExternalWorkerDirection,
          validFrom: point.validFrom?.toISOString(),
          validTo: point.validTo?.toISOString() ?? null,
        };
        return point.id === null
          ? api.post("declaration-points", { json: payload })
          : api.patch(`declaration-points/${point.id}`, { json: payload });
      }),
    );
    await loadPoints();
    toast.add({
      severity: "success",
      summary: t("master_data_saved_summary"),
      detail: t("master_data_pdf_save_success"),
      life: 3000,
    });
  } catch (error) {
    if (error instanceof HTTPError) {
      const response = (error.data ?? {}) as { message?: string | string[] };
      errorMessage.value = Array.isArray(response.message)
        ? response.message.join(" ")
        : (response.message ?? t("master_data_pdf_save_error"));
    } else {
      errorMessage.value = t("master_data_server_error");
    }
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    saving.value = false;
  }
}

onMounted(() => void loadPoints());
</script>

<template>
  <section class="flex h-full min-h-0 flex-col gap-4">
    <header class="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <h3 class="text-xl font-semibold">
        {{ $t("master_data_pdf_editor_title") }}
      </h3>
      <Button :label="t('master_data_preview')" icon="pi pi-eye" :disabled="loading" @click="previewVisible = true" />
    </header>
    <PdfPreviewDialog v-if="previewVisible" v-model:visible="previewVisible" :points="points" />

    <Message v-if="errorMessage" severity="error">{{ errorMessage }}</Message>
    <div v-if="loading" class="flex justify-center py-10">
      <ProgressSpinner />
    </div>

    <div v-else class="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
      <div class="grid gap-5">
        <Fieldset
          v-for="section in groupedPoints"
          :key="section.key"
          :legend="section.label"
          v-model:collapsed="collapsedSections[section.key]"
          toggleable
        >
          <FullscreenSectionEditor :label="t('editor_section_title', { section: section.label })" :add-label="t('master_data_add_pdf_point')" :save-label="t('master_data_save_pdf')" :saving="saving" :error="errorMessage" @add="addPoint(section.value, 'PDF', section.externalWorkerDirection)" @save="savePoints">
            <template #preview><SectionTextPreview :items="section.points.map(point => ({ hu: point.textHu, en: point.textEn }))" /></template>
            <template #default>
          <OrderList
            :model-value="section.points"
            data-key="orderKey"
            class="content-order-list"
            scroll-height="34rem"
            @update:model-value="reorderPoints"
          >
            <template #option="{ option: point, index }">
              <Fieldset
                class="w-full"
                :legend="$t('master_data_pdf_point', { number: index + 1 })"
                @keydown.stop
              >
                <div class="grid gap-4 md:grid-cols-2">
                  <label class="grid gap-2"
                    ><span>{{ $t("master_data_hungarian_text") }}</span
                    ><Textarea
                      v-model="point.textHu"
                      rows="2"
                      auto-resize
                      fluid
                  /></label>
                  <label class="grid gap-2"
                    ><span>{{ $t("master_data_english_text") }}</span
                    ><Textarea
                      v-model="point.textEn"
                      rows="2"
                      auto-resize
                      fluid
                  /></label>
                </div>
                <div class="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end">
                  <ValidityPeriodEditor
                    v-model:valid-from="point.validFrom"
                    v-model:valid-to="point.validTo"
                  ><template #actions><Button
                    :label="$t('master_data_delete')"
                    icon="pi pi-trash"
                    severity="danger"
                    :disabled="saving"
                    class="document-danger-button"
                    @click.stop="confirmRemove(point)"
                  /></template></ValidityPeriodEditor>
                </div>
              </Fieldset>
            </template>
          </OrderList>
                      </template>
          </FullscreenSectionEditor>
        </Fieldset>

        <Fieldset
          v-model:collapsed="collapsedSections.NDA"
          :legend="$t('master_data_nda')"
          toggleable
        >
          <FullscreenSectionEditor :label="t('editor_section_title', { section: t('master_data_nda') })" :add-label="t('master_data_add_nda_point')" :save-label="t('master_data_save_pdf')" :saving="saving" :error="errorMessage" @add="addPoint('GENERAL', 'NDA')" @save="savePoints">
            <template #preview><SectionTextPreview :items="ndaPoints.map(point => ({ hu: point.textHu, en: point.textEn }))" /></template>
            <template #default>
          <OrderList
            :model-value="ndaPoints"
            data-key="orderKey"
            class="content-order-list"
            scroll-height="34rem"
            @update:model-value="reorderPoints"
          >
            <template #option="{ option: point, index }">
              <Fieldset
                class="w-full"
                :legend="$t('master_data_nda_point', { number: index + 1 })"
                @keydown.stop
              >
                <div class="grid gap-4 md:grid-cols-2">
                  <label class="grid gap-2"
                    ><span>{{ $t("master_data_hungarian_text") }}</span
                    ><Textarea
                      v-model="point.textHu"
                      rows="2"
                      auto-resize
                      fluid
                  /></label>
                  <label class="grid gap-2"
                    ><span>{{ $t("master_data_english_text") }}</span
                    ><Textarea
                      v-model="point.textEn"
                      rows="2"
                      auto-resize
                      fluid
                  /></label>
                </div>
                <div class="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end">
                  <ValidityPeriodEditor
                    v-model:valid-from="point.validFrom"
                    v-model:valid-to="point.validTo"
                  ><template #actions><Button
                    :label="$t('master_data_delete')"
                    icon="pi pi-trash"
                    severity="danger"
                    :disabled="saving"
                    class="document-danger-button"
                    @click.stop="confirmRemove(point)"
                  /></template></ValidityPeriodEditor>
                </div>
              </Fieldset>
            </template>
          </OrderList>
                      </template>
          </FullscreenSectionEditor>
        </Fieldset>
      </div>
    </div>

    <DocumentEditorSaveBar
      :label="$t('master_data_save_pdf')"
      :loading="saving"
      :disabled="loading"
      @save="savePoints"
    />
  </section>
</template>

<style scoped>
.content-order-list :deep(.p-orderlist-list-container) {
  width: 100%;
}

.content-order-list :deep(.p-orderlist-list) {
  display: grid;
  gap: 1rem;
  max-height: none;
}

.content-order-list :deep(.p-orderlist-option) {
  align-items: flex-start;
}
</style>
