<script setup lang="ts">
import { useToast } from "primevue/usetoast";
const toast = useToast();
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { HTTPError } from "ky";
import {
  Button,
  Card,
  Dialog,
  InputNumber,
  Select,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Textarea,
  ToggleSwitch,
} from "primevue";

import { api } from "../../shared/utils/api";
import PdfContentEditor from "../components/editors/PdfContentEditor.vue";
import PrivacyNoticeEditor from "../components/editors/PrivacyNoticeEditor.vue";

type Usage = "DECLARATION" | "PDF" | "BOTH" | "NDA";
type Section =
  | "GENERAL"
  | "VISITOR_DECLARATION"
  | "GENERAL_SAFETY"
  | "CLOTHING_HYGIENE"
  | "HEALTH_DECLARATION";

interface DeclarationPoint {
  id: number;
  textHu: string;
  textEn: string;
  usage: Usage;
  section: Section;
  sortOrder: number;
  isRequired: boolean;
  isActive: boolean;
}

interface PointForm {
  textHu: string;
  textEn: string;
  usage: Usage;
  section: Section;
  sortOrder: number;
  isRequired: boolean;
  isActive: boolean;
}

const { t } = useI18n();

const points = ref<DeclarationPoint[]>([]);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const dialogVisible = ref(false);
const editingId = ref<number | null>(null);

const usageOptions = computed(
  () =>
    [
      { label: t("master_data_usage_declaration"), value: "DECLARATION" },
      { label: t("master_data_pdf"), value: "PDF" },
      { label: t("master_data_usage_both"), value: "BOTH" },
    ] satisfies Array<{ label: string; value: Usage }>,
);

const sectionOptions = computed(
  () =>
    [
      { label: t("master_data_section_general"), value: "GENERAL" },
      {
        label: t("master_data_section_visitor_declaration"),
        value: "VISITOR_DECLARATION",
      },
      {
        label: t("master_data_section_general_safety"),
        value: "GENERAL_SAFETY",
      },
      {
        label: t("master_data_section_clothing_hygiene"),
        value: "CLOTHING_HYGIENE",
      },
      { label: t("master_data_section_health"), value: "HEALTH_DECLARATION" },
    ] satisfies Array<{ label: string; value: Section }>,
);

const emptyForm = (): PointForm => ({
  textHu: "",
  textEn: "",
  usage: "DECLARATION",
  section: "GENERAL",
  sortOrder: 0,
  isRequired: true,
  isActive: true,
});

const form = ref<PointForm>(emptyForm());

async function loadPoints() {
  loading.value = true;
  errorMessage.value = "";

  try {
    points.value = await api
      .get("declaration-points/admin")
      .json<DeclarationPoint[]>();
  } catch {
    errorMessage.value = t("master_data_load_points_error");
    toast.add({ severity: 'error', summary: t('toast_error'), detail: t('master_data_load_points_error'), life: 7000 });
  } finally {
    loading.value = false;
  }
}

async function savePoint() {
  if (!form.value.textHu.trim() || !form.value.textEn.trim()) {
    errorMessage.value = t("master_data_required_texts_error");
    return;
  }

  saving.value = true;
  errorMessage.value = "";

  try {
    const request =
      editingId.value === null
        ? api.post("declaration-points", { json: form.value })
        : api.patch("declaration-points/" + editingId.value, {
            json: form.value,
          });

    await request.json<DeclarationPoint>();
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('toast_point_saved'), life: 4000 });
    dialogVisible.value = false;
    await loadPoints();
  } catch (error) {
    if (error instanceof HTTPError) {
      const response = (error.data ?? {}) as { message?: string | string[] };
      errorMessage.value = Array.isArray(response.message)
        ? response.message.join(" ")
        : (response.message ?? t("master_data_save_point_error"));
    } else {
      errorMessage.value = t("master_data_server_error");
    }
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  void loadPoints();
});
</script>

<template>
  <div class="h-full min-h-0">
    <Card
      class="h-full overflow-hidden"
      :pt="{
        body: { class: 'flex h-full flex-col' },
        content: { class: 'min-h-0 flex-1 overflow-hidden pb-0' },
      }"
    >
      <template #content>
        <Tabs
          value="declaration"
          class="flex h-full min-h-0 flex-col overflow-hidden rounded-xl"
        >
          <TabList class="flex shrink-0">
            <Tab value="declaration" class="flex-1 justify-center">
              <i class="pi pi-file-edit mr-2" />
              {{ $t("master_data_declaration") }}
            </Tab>

            <Tab value="pdf" class="flex-1 justify-center">
              <i class="pi pi-file-pdf mr-2" />
              PDF
            </Tab>
          </TabList>

          <TabPanels class="min-h-0 flex-1 overflow-hidden">
            <TabPanel value="declaration" class="h-full">
              <PrivacyNoticeEditor />
            </TabPanel>

            <TabPanel value="pdf" class="h-full">
              <PdfContentEditor />
            </TabPanel>
          </TabPanels>
        </Tabs>
      </template>
    </Card>

    <Dialog
      v-model:visible="dialogVisible"
      modal
      :header="
        editingId === null
          ? $t('master_data_new_declaration_point')
          : $t('master_data_edit_declaration_point')
      "
      class="w-full max-w-4xl"
    >
      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
        <label class="grid gap-2">
          <span>{{ $t("master_data_hungarian_text") }}</span>
          <Textarea v-model="form.textHu" rows="10" auto-resize fluid />
        </label>

        <label class="grid gap-2">
          <span>{{ $t("master_data_english_text") }}</span>
          <Textarea v-model="form.textEn" rows="10" auto-resize fluid />
        </label>

        <label class="grid gap-2">
          <span>{{ $t("master_data_usage") }}</span>
          <Select
            v-model="form.usage"
            :options="usageOptions"
            option-label="label"
            option-value="value"
            fluid
          />
        </label>

        <label class="grid gap-2">
          <span>{{ $t("master_data_section") }}</span>
          <Select
            v-model="form.section"
            :options="sectionOptions"
            option-label="label"
            option-value="value"
            fluid
          />
        </label>

        <label class="grid gap-2">
          <span>{{ $t("master_data_sort_order") }}</span>
          <InputNumber v-model="form.sortOrder" :min="0" fluid />
        </label>

        <div class="flex flex-col justify-center gap-4">
          <label class="flex items-center justify-between gap-4">
            <span>{{ $t("master_data_active") }}</span>
            <ToggleSwitch v-model="form.isActive" />
          </label>
        </div>
      </div>

      <template #footer>
        <Button
          :label="$t('master_data_cancel')"
          severity="secondary"
          outlined
          @click="dialogVisible = false"
        />
        <Button
          :label="$t('master_data_save')"
          icon="pi pi-save"
          :loading="saving"
          @click="savePoint"
        />
      </template>
    </Dialog>
  </div>
</template>
