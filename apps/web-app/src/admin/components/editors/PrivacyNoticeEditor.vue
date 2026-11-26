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
import { privacyNoticeEn } from "../../../porta/content/privacy-notice.en";
import { privacyNoticeHu } from "../../../porta/content/privacy-notice.hu";
import type {
  PrivacyNoticeContent,
  PrivacyNoticeContentValidity,
  PrivacyNoticeValidityPeriod,
  PrivacyNoticeRecord,
} from "../../../porta/types/privacy-notice";
import { useToast } from "primevue/usetoast";
import DeclarationPreviewDialog from "../DeclarationPreviewDialog.vue";
import SectionTextPreview from "./SectionTextPreview.vue";
import FullscreenSectionEditor from "./FullscreenSectionEditor.vue";
import DocumentEditorSaveBar from "./DocumentEditorSaveBar.vue";
import ValidityPeriodEditor from "./ValidityPeriodEditor.vue";

const { t } = useI18n();
const confirm = useConfirm();
function confirmRemoveItem<T>(items: T[], item: T) {
  confirm.require({
    header: t('master_data_declaration_delete_title'),
    message: t('master_data_declaration_delete_confirmation'),
    icon: 'pi pi-exclamation-triangle',
    rejectLabel: t('master_data_cancel'),
    acceptLabel: t('master_data_delete'),
    rejectClass: 'p-button-secondary',
    acceptClass: 'p-button-danger document-danger-button',
    accept: () => {
      const index = items.indexOf(item);
      if (index >= 0) {
        items.splice(index, 1);
        notifyDraftChange('editor_item_removed');
      }
    },
  });
}
const previewVisible = ref(false);
function openPreview() {
  syncEditorItemsToContent();
  previewVisible.value = true;
}

const collapsedSections = ref({
  documentTitle: true,
  introductions: true,
  tableSections: true,
  dataSubjectRights: true,
  closingTexts: true,
});


const loading = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const toast = useToast();
const contentHu = ref<PrivacyNoticeContent>(structuredClone(privacyNoticeHu));
const contentEn = ref<PrivacyNoticeContent>(structuredClone(privacyNoticeEn));
const currentNoticeValidity = ref<PrivacyNoticeContentValidity | null>(null);
const defaultValidityPeriod = ref<PrivacyNoticeValidityPeriod>();

interface BilingualTextItem {
  orderKey: string;
  textHu: string;
  textEn: string;
  validFrom: Date;
  validTo: Date | null;
}

interface BilingualRowItem {
  orderKey: string;
  rowHu: PrivacyNoticeContent["sections"][number]["rows"][number];
  rowEn: PrivacyNoticeContent["sections"][number]["rows"][number];
  validFrom: Date;
  validTo: Date | null;
}

interface BilingualSectionItem {
  orderKey: string;
  titleHu: string;
  titleEn: string;
  rows: BilingualRowItem[];
  validFrom: Date;
  validTo: Date | null;
}

const introductionItems = ref<BilingualTextItem[]>([]);
const rightItems = ref<BilingualTextItem[]>([]);
const closingItems = ref<BilingualTextItem[]>([]);
const tableSectionItems = ref<BilingualSectionItem[]>([]);
let nextOrderKey = 1;

function notifyDraftChange(key: string) {
  toast.add({ severity: 'success', summary: t('toast_success'), detail: t(key), life: 4000 });
}
const textPreview = (items: BilingualTextItem[]) => items.map(item => ({ hu: item.textHu, en: item.textEn }));
const tablePreview = computed(() => tableSectionItems.value.flatMap(section => [
  { hu: section.titleHu, en: section.titleEn },
  ...section.rows.map(row => ({
    hu: [row.rowHu.label, row.rowHu.value, ...(row.rowHu.bullets ?? []).map(text => '• ' + text)].filter(Boolean).join('\n'),
    en: [row.rowEn.label, row.rowEn.value, ...(row.rowEn.bullets ?? []).map(text => '• ' + text)].filter(Boolean).join('\n'),
  })),
]));
function newValidity(): PrivacyNoticeValidityPeriod {
  return { validFrom: new Date().toISOString(), validTo: null };
}
function addIntroduction() {
  introductionItems.value.push(createTextItem('', '', newValidity()));
  notifyDraftChange('editor_item_added');
}
function addRight() {
  rightItems.value.push(createTextItem('', '', newValidity()));
  notifyDraftChange('editor_item_added');
}
function addClosing() {
  closingItems.value.push(createTextItem('', '', newValidity()));
  notifyDraftChange('editor_item_added');
}
function addSection() {
  tableSectionItems.value.push({
    orderKey: nextKey('section'), titleHu: '', titleEn: '', rows: [],
    validFrom: new Date(), validTo: null,
  });
  notifyDraftChange('editor_item_added');
}
function addRow(section: BilingualSectionItem) {
  section.rows.push(createRowItem(
    { label: '', value: '', bullets: [] },
    { label: '', value: '', bullets: [] },
    newValidity(),
  ));
  notifyDraftChange('editor_item_added');
}

function reorderIntroductions(items: BilingualTextItem[]) {
  introductionItems.value = items;
}

function reorderSections(items: BilingualSectionItem[]) {
  tableSectionItems.value = items;
}

function reorderRows(section: BilingualSectionItem, items: BilingualRowItem[]) {
  section.rows = items;
}

function reorderRights(items: BilingualTextItem[]) {
  rightItems.value = items;
}

function reorderClosing(items: BilingualTextItem[]) {
  closingItems.value = items;
}

function stopInteractiveEvent(event: Event) {
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    target.closest("textarea, input, button, .p-datepicker")
  ) {
    event.stopPropagation();
  }
}

function nextKey(prefix: string) {
  return `${prefix}-${nextOrderKey++}`;
}


function toValidityDates(period?: PrivacyNoticeValidityPeriod) {
  const effectivePeriod = period ?? defaultValidityPeriod.value;
  return {
    validFrom: effectivePeriod?.validFrom
      ? new Date(effectivePeriod.validFrom)
      : new Date(),
    validTo: effectivePeriod?.validTo
      ? new Date(effectivePeriod.validTo)
      : null,
  };
}

function createTextItem(
  textHu: string,
  textEn: string,
  period?: PrivacyNoticeValidityPeriod,
): BilingualTextItem {
  return {
    orderKey: nextKey("text"),
    textHu,
    textEn,
    ...toValidityDates(period),
  };
}

function createRowItem(
  rowHu: BilingualRowItem["rowHu"],
  rowEn: BilingualRowItem["rowEn"],
  period?: PrivacyNoticeValidityPeriod,
): BilingualRowItem {
  return {
    orderKey: nextKey("row"),
    rowHu: cloneRow(rowHu),
    rowEn: cloneRow(rowEn),
    ...toValidityDates(period),
  };
}

function cloneRow(row: BilingualRowItem["rowHu"]) {
  return {
    label: row.label ?? "",
    value: row.value ?? "",
    bullets: [...(row.bullets ?? [])],
  };
}

function hydrateEditorItems() {
  const validity = currentNoticeValidity.value;
  const introductionsHu = contentHu.value.introductions ?? [];
  const introductionsEn = contentEn.value.introductions ?? [];
  const rightsHu = contentHu.value.rights ?? [];
  const rightsEn = contentEn.value.rights ?? [];
  const closingHu = contentHu.value.closing ?? [];
  const closingEn = contentEn.value.closing ?? [];
  const sectionsHu = contentHu.value.sections ?? [];
  const sectionsEn = contentEn.value.sections ?? [];

  introductionItems.value = introductionsHu.map((textHu, index) =>
    createTextItem(
      textHu,
      introductionsEn[index] ?? "",
      validity?.introductions?.[index],
    ),
  );
  rightItems.value = rightsHu.map((textHu, index) =>
    createTextItem(textHu, rightsEn[index] ?? "", validity?.rights?.[index]),
  );
  closingItems.value = closingHu.map((textHu, index) =>
    createTextItem(textHu, closingEn[index] ?? "", validity?.closing?.[index]),
  );
  tableSectionItems.value = sectionsHu.map((sectionHu, index) => {
    const sectionEn = sectionsEn[index] ?? {
      title: "",
      rows: [],
    };
    const rowsHu = sectionHu.rows ?? [];
    const rowsEn = sectionEn.rows ?? [];

    const sectionValidity = validity?.sections?.[index];
    return {
      orderKey: nextKey("section"),
      titleHu: sectionHu.title,
      titleEn: sectionEn.title,
      rows: rowsHu.map((rowHu, rowIndex) =>
        createRowItem(
          rowHu,
          rowsEn[rowIndex] ?? { label: "", value: "", bullets: [] },
          sectionValidity?.rows?.[rowIndex],
        ),
      ),
      ...toValidityDates(sectionValidity),
    };
  });
}

function syncEditorItemsToContent() {
  contentHu.value.introductions = introductionItems.value.map(
    ({ textHu }) => textHu,
  );
  contentEn.value.introductions = introductionItems.value.map(
    ({ textEn }) => textEn,
  );
  contentHu.value.rights = rightItems.value.map(({ textHu }) => textHu);
  contentEn.value.rights = rightItems.value.map(({ textEn }) => textEn);
  contentHu.value.closing = closingItems.value.map(({ textHu }) => textHu);
  contentEn.value.closing = closingItems.value.map(({ textEn }) => textEn);
  contentHu.value.sections = tableSectionItems.value.map((section) => ({
    title: section.titleHu,
    rows: section.rows.map(({ rowHu }) => cloneRow(rowHu)),
  }));
  contentEn.value.sections = tableSectionItems.value.map((section) => ({
    title: section.titleEn,
    rows: section.rows.map(({ rowEn }) => cloneRow(rowEn)),
  }));
}

function serializePeriod(value: {
  validFrom: Date;
  validTo: Date | null;
}): PrivacyNoticeValidityPeriod {
  return {
    validFrom: value.validFrom.toISOString(),
    validTo: value.validTo?.toISOString() ?? null,
  };
}

function createContentValidity(): PrivacyNoticeContentValidity {
  return {
    introductions: introductionItems.value.map(serializePeriod),
    sections: tableSectionItems.value.map((section) => ({
      ...serializePeriod(section),
      rows: section.rows.map(serializePeriod),
    })),
    rights: rightItems.value.map(serializePeriod),
    closing: closingItems.value.map(serializePeriod),
  };
}

function hasInvalidValidity() {
  const periods = [
    ...introductionItems.value,
    ...rightItems.value,
    ...closingItems.value,
    ...tableSectionItems.value,
    ...tableSectionItems.value.flatMap((section) => section.rows),
  ];

  return periods.some(
    ({ validFrom, validTo }) => validTo !== null && validTo <= validFrom,
  );
}

function setSectionCollapsed(
  section: keyof typeof collapsedSections.value,
  collapsed: boolean,
) {
  if (!collapsed) {
    for (const key of Object.keys(collapsedSections.value) as Array<
      keyof typeof collapsedSections.value
    >) {
      collapsedSections.value[key] = true;
    }
  }

  collapsedSections.value[section] = collapsed;
}

function resetToDefaults() {
  contentHu.value = structuredClone(privacyNoticeHu);
  contentEn.value = structuredClone(privacyNoticeEn);
  currentNoticeValidity.value = null;
  defaultValidityPeriod.value = undefined;
  hydrateEditorItems();
}

async function loadNotice() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const notice = await api
      .get("privacy-notices/admin")
      .json<PrivacyNoticeRecord>();
    contentHu.value = structuredClone(notice.contentHu);
    contentEn.value = structuredClone(notice.contentEn);
    defaultValidityPeriod.value = {
      validFrom: notice.validFrom,
      validTo: notice.validTo,
    };
    currentNoticeValidity.value = notice.contentValidity;
    hydrateEditorItems();
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 404) {
      resetToDefaults();
    } else {
      errorMessage.value = t("master_data_privacy_load_error");
      toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
    }
  } finally {
    loading.value = false;
  }
}

async function saveNotice() {
  if (hasInvalidValidity()) {
    errorMessage.value = t("master_data_validity_error");
    return;
  }
  saving.value = true;
  errorMessage.value = "";

  try {
    syncEditorItemsToContent();
    await api.patch("privacy-notices/active", {
      json: {
        contentHu: contentHu.value,
        contentEn: contentEn.value,
        contentValidity: createContentValidity(),
      },
    });
    toast.add({
      severity: "success",
      summary: t("master_data_saved_summary"),
      detail: t("master_data_privacy_save_success"),
      life: 3000,
    });
  } catch (error) {
    if (error instanceof HTTPError) {
      const response = (error.data ?? {}) as { message?: string | string[] };
      errorMessage.value = Array.isArray(response.message)
        ? response.message.join(" ")
        : (response.message ?? t("master_data_privacy_save_error"));
    } else {
      errorMessage.value = t("master_data_server_error");
    }
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  void loadNotice();
});
</script>

<template>
  <section class="flex h-full min-h-0 flex-col gap-5">
    <header class="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <h3 class="text-xl font-semibold">
        {{ $t("master_data_privacy_editor_title") }}
      </h3>
      <Button :label="t('master_data_preview')" icon="pi pi-eye" :disabled="loading" @click="openPreview" />
    </header>
    <DeclarationPreviewDialog v-if="previewVisible" v-model:visible="previewVisible" :content-hu="contentHu" :content-en="contentEn" />
    <div v-if="loading" class="flex justify-center py-10">
      <ProgressSpinner />
    </div>

    <div
      v-else
      class="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain pr-1"
    >
      <Message v-if="errorMessage" severity="error">
        {{ errorMessage }}
      </Message>
      <Fieldset
        :collapsed="collapsedSections.documentTitle"
        :legend="$t('master_data_document_title')"
        toggleable
        @update:collapsed="setSectionCollapsed('documentTitle', $event)"
      >
        <FullscreenSectionEditor :label="t('master_data_edit_document_title')" :saving="saving" :error="errorMessage" @save="saveNotice">
          <template #preview><SectionTextPreview :items="[{ hu: contentHu.title, en: contentEn.title }]" /></template>
          <template #default>
        <div class="grid gap-4 md:grid-cols-2">
          <label class="grid gap-2">
            <span>{{ $t("master_data_hungarian_title") }}</span>
            <Textarea v-model="contentHu.title" rows="2" auto-resize fluid />
          </label>
          <label class="grid gap-2">
            <span>{{ $t("master_data_english_title") }}</span>
            <Textarea v-model="contentEn.title" rows="2" auto-resize fluid />
          </label>
        </div>
                  </template>
        </FullscreenSectionEditor>
      </Fieldset>

      <Fieldset
        :collapsed="collapsedSections.introductions"
        :legend="$t('master_data_introductions')"
        toggleable
        @update:collapsed="setSectionCollapsed('introductions', $event)"
      >
        <FullscreenSectionEditor :label="t('master_data_edit_introductions')" :add-label="t('master_data_add_introduction')" @add="addIntroduction" :saving="saving" :error="errorMessage" @save="saveNotice">
          <template #preview><SectionTextPreview :items="textPreview(introductionItems)" /></template>
          <template #default>

        <OrderList
          id="introduction-editor"
          :model-value="introductionItems"
          data-key="orderKey"
          class="content-order-list"
          scroll-height="34rem"
          @update:model-value="reorderIntroductions"
        >
          <template #option="{ option: item, index }">
            <Fieldset
              class="w-full"
              :legend="
                $t('master_data_introduction_point', { number: index + 1 })
              "
              @pointerdown="stopInteractiveEvent"
              @mousedown="stopInteractiveEvent"
              @click="stopInteractiveEvent"
              @keydown="stopInteractiveEvent"
            >
              <div class="grid w-full gap-3 md:grid-cols-2">
                <Textarea
                  v-model="item.textHu"
                  :placeholder="
                    $t('master_data_hungarian_introduction', {
                      number: index + 1,
                    })
                  "
                  rows="3"
                  auto-resize
                  fluid
                />
                <Textarea
                  v-model="item.textEn"
                  :placeholder="
                    $t('master_data_english_introduction', {
                      number: index + 1,
                    })
                  "
                  rows="3"
                  auto-resize
                  fluid
                />
                <ValidityPeriodEditor
                  v-model:valid-from="item.validFrom"
                  v-model:valid-to="item.validTo"
                  class="md:col-span-2"
                ><template #actions><Button :label="t('master_data_delete')" icon="pi pi-trash" severity="danger" :disabled="saving" class="document-danger-button" @click.stop="confirmRemoveItem(introductionItems, item)" /></template></ValidityPeriodEditor>
              </div>
            </Fieldset>
          </template>
        </OrderList>
                  </template>
        </FullscreenSectionEditor>
      </Fieldset>

      <Fieldset
        :collapsed="collapsedSections.tableSections"
        :legend="$t('master_data_table_sections')"
        toggleable
        @update:collapsed="setSectionCollapsed('tableSections', $event)"
      >
        <FullscreenSectionEditor :label="t('master_data_edit_table_sections')" :add-label="t('master_data_add_table_section')" @add="addSection" :saving="saving" :error="errorMessage" @save="saveNotice">
          <template #preview><SectionTextPreview :items="tablePreview" /></template>
          <template #default>


        <OrderList
          :model-value="tableSectionItems"
          data-key="orderKey"
          class="content-order-list"
          scroll-height="34rem"
          @update:model-value="reorderSections"
        >
          <template #option="{ option: section, index: sectionIndex }">
            <Fieldset
              class="w-full"
              :legend="
                $t('master_data_table_section', { number: sectionIndex + 1 })
              "
              @pointerdown="stopInteractiveEvent"
              @mousedown="stopInteractiveEvent"
              @click="stopInteractiveEvent"
              @keydown="stopInteractiveEvent"
            >
              <div class="grid gap-5">
                <div class="grid gap-4 md:grid-cols-2">
                  <Textarea
                    v-model="section.titleHu"
                    :placeholder="$t('master_data_hungarian_section_title')"
                    rows="2"
                    auto-resize
                    fluid
                  />

                  <Textarea
                    v-model="section.titleEn"
                    :placeholder="$t('master_data_english_section_title')"
                    rows="2"
                    auto-resize
                    fluid
                  />
                </div>
                <ValidityPeriodEditor
                  v-model:valid-from="section.validFrom"
                  v-model:valid-to="section.validTo"
                ><template #actions><Button :label="t('master_data_delete')" icon="pi pi-trash" severity="danger" :disabled="saving" class="document-danger-button" @click.stop="confirmRemoveItem(tableSectionItems, section)" /></template></ValidityPeriodEditor>

                <Button :label="t('master_data_add_row')" icon="pi pi-plus" :disabled="saving" class="w-fit" @click.stop="addRow(section)" />
                <OrderList
                  :model-value="section.rows"
                  data-key="orderKey"
                  class="content-order-list"
                  scroll-height="30rem"
                  @update:model-value="reorderRows(section, $event)"
                >
                  <template #option="{ option: row, index: rowIndex }">
                    <Fieldset
                      class="w-full"
                      :legend="$t('master_data_row', { number: rowIndex + 1 })"
                      @pointerdown="stopInteractiveEvent"
                      @mousedown="stopInteractiveEvent"
                      @click="stopInteractiveEvent"
                      @keydown="stopInteractiveEvent"
                    >
                      <div class="grid gap-4 md:grid-cols-2">
                        <div class="grid gap-3">
                          <Textarea
                            v-model="row.rowHu.label"
                            :placeholder="
                              $t('master_data_hungarian_field_name')
                            "
                            rows="2"
                            auto-resize
                            fluid
                          />

                          <Textarea
                            v-model="row.rowHu.value"
                            :placeholder="$t('master_data_hungarian_content')"
                            rows="2"
                            auto-resize
                            fluid
                          />

                          <Textarea
                            v-for="(_, bulletIndex) in row.rowHu.bullets ?? []"
                            :key="`hu-bullet-${bulletIndex}`"
                            v-model="row.rowHu.bullets![bulletIndex]"
                            :placeholder="
                              $t('master_data_hungarian_bullet', {
                                number: Number(bulletIndex) + 1,
                              })
                            "
                            rows="2"
                            auto-resize
                            fluid
                          />
                        </div>

                        <div class="grid gap-3">
                          <Textarea
                            v-model="row.rowEn.label"
                            :placeholder="$t('master_data_english_field_name')"
                            rows="2"
                            auto-resize
                            fluid
                          />
                          <Textarea
                            v-model="row.rowEn.value"
                            :placeholder="$t('master_data_english_content')"
                            rows="2"
                            auto-resize
                            fluid
                          />
                          <Textarea
                            v-for="(_, bulletIndex) in row.rowEn.bullets ?? []"
                            :key="`en-bullet-${bulletIndex}`"
                            v-model="row.rowEn.bullets![bulletIndex]"
                            :placeholder="
                              $t('master_data_english_bullet', {
                                number: Number(bulletIndex) + 1,
                              })
                            "
                            rows="2"
                            auto-resize
                            fluid
                          />
                        </div>
                      </div>
                      <ValidityPeriodEditor
                        v-model:valid-from="row.validFrom"
                        v-model:valid-to="row.validTo"
                        class="mt-4"
                      ><template #actions><Button :label="t('master_data_delete')" icon="pi pi-trash" severity="danger" :disabled="saving" class="document-danger-button" @click.stop="confirmRemoveItem(section.rows, row)" /></template></ValidityPeriodEditor>


                    </Fieldset>
                  </template>
                </OrderList>
              </div>
            </Fieldset>
          </template>
        </OrderList>
                  </template>
        </FullscreenSectionEditor>
      </Fieldset>

      <Fieldset
        :collapsed="collapsedSections.dataSubjectRights"
        :legend="$t('master_data_data_subject_rights')"
        toggleable
        @update:collapsed="setSectionCollapsed('dataSubjectRights', $event)"
      >
        <FullscreenSectionEditor :label="t('master_data_edit_rights')" :add-label="t('master_data_add_right')" @add="addRight" :saving="saving" :error="errorMessage" @save="saveNotice">
          <template #preview><SectionTextPreview :items="[{ hu: contentHu.rightsIntro, en: contentEn.rightsIntro }, ...textPreview(rightItems)]" /></template>
          <template #default>

        <div class="mb-4 grid gap-4 md:grid-cols-2">
          <Textarea
            v-model="contentHu.rightsIntro"
            rows="2"
            auto-resize
            fluid
          />
          <Textarea
            v-model="contentEn.rightsIntro"
            rows="2"
            auto-resize
            fluid
          />
        </div>
        <OrderList
          :model-value="rightItems"
          data-key="orderKey"
          class="content-order-list"
          scroll-height="34rem"
          @update:model-value="reorderRights"
        >
          <template #option="{ option: item, index }">
            <Fieldset
              class="w-full"
              :legend="$t('master_data_right_point', { number: index + 1 })"
              @pointerdown="stopInteractiveEvent"
              @mousedown="stopInteractiveEvent"
              @click="stopInteractiveEvent"
              @keydown="stopInteractiveEvent"
            >
              <div class="grid w-full gap-3 md:grid-cols-2">
                <Textarea v-model="item.textHu" rows="2" auto-resize fluid />

                <Textarea v-model="item.textEn" rows="2" auto-resize fluid />
                <ValidityPeriodEditor
                  v-model:valid-from="item.validFrom"
                  v-model:valid-to="item.validTo"
                  class="md:col-span-2"
                ><template #actions><Button :label="t('master_data_delete')" icon="pi pi-trash" severity="danger" :disabled="saving" class="document-danger-button" @click.stop="confirmRemoveItem(rightItems, item)" /></template></ValidityPeriodEditor>
              </div>
            </Fieldset>
          </template>
        </OrderList>
                  </template>
        </FullscreenSectionEditor>
      </Fieldset>

      <Fieldset
        :collapsed="collapsedSections.closingTexts"
        :legend="$t('master_data_closing_texts')"
        toggleable
        @update:collapsed="setSectionCollapsed('closingTexts', $event)"
      >
        <FullscreenSectionEditor :label="t('master_data_edit_closing')" :add-label="t('master_data_add_closing')" @add="addClosing" :saving="saving" :error="errorMessage" @save="saveNotice">
          <template #preview><SectionTextPreview :items="textPreview(closingItems)" /></template>
          <template #default>

        <OrderList
          :model-value="closingItems"
          data-key="orderKey"
          class="content-order-list"
          scroll-height="34rem"
          @update:model-value="reorderClosing"
        >
          <template #option="{ option: item, index }">
            <Fieldset
              class="w-full"
              :legend="$t('master_data_closing_point', { number: index + 1 })"
              @pointerdown="stopInteractiveEvent"
              @mousedown="stopInteractiveEvent"
              @click="stopInteractiveEvent"
              @keydown="stopInteractiveEvent"
            >
              <div class="grid w-full gap-3 md:grid-cols-2">
                <Textarea v-model="item.textHu" rows="2" auto-resize fluid />
                <Textarea v-model="item.textEn" rows="2" auto-resize fluid />
                <ValidityPeriodEditor
                  v-model:valid-from="item.validFrom"
                  v-model:valid-to="item.validTo"
                  class="md:col-span-2"
                ><template #actions><Button :label="t('master_data_delete')" icon="pi pi-trash" severity="danger" :disabled="saving" class="document-danger-button" @click.stop="confirmRemoveItem(closingItems, item)" /></template></ValidityPeriodEditor>
              </div>
            </Fieldset>
          </template>
        </OrderList>
                  </template>
        </FullscreenSectionEditor>
      </Fieldset>
    </div>

    <DocumentEditorSaveBar
      :label="$t('master_data_save_declaration')"
      :loading="saving"
      :disabled="loading"
      @save="saveNotice"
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
