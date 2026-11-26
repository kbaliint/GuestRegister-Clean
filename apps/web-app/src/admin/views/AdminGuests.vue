<script setup lang="ts">
import { useToast } from "primevue/usetoast";
const toast = useToast();
import { computed, onMounted, ref } from "vue";
import { FilterMatchMode } from "@primevue/core/api";
import { useI18n } from "vue-i18n";
import Button from "primevue/button";
import Column from "primevue/column";
import DataTable from "primevue/datatable";
import InputText from "primevue/inputtext";
import Select from "primevue/select";
import SelectButton from "primevue/selectbutton";
import SplitButton from "primevue/splitbutton";
import Tag from "primevue/tag";
import Card from "primevue/card";

import { api } from "../../shared/utils/api";
import GuestDetailsDialog from "../components/GuestDetailsDialog.vue";

type RegistrationStatus = "DRAFT" | "COMPLETED" | "CANCELLED";
interface GuestVisitListItem {
  id: number;
  sysApiID: number | null;
  lastName: string;
  firstName: string;
  companyName: string;
  arrivalAt: string;
  checkedOutAt: string | null;
  registrationStatus: RegistrationStatus;
  visitPurpose: { nameHu: string; nameEn: string } | null;
  hostDepartment: { nameHu: string; nameEn: string } | null;
}
interface AdminGuestPage {
  data: GuestVisitListItem[];
  total: number;
}
interface PageEvent {
  first: number;
  rows: number;
}
interface SortEvent {
  sortField?: string | ((item: GuestVisitListItem) => string);
  sortOrder?: number | null;
}

const { t, locale } = useI18n();
const guests = ref<GuestVisitListItem[]>([]);
const totalRecords = ref(0);
const guestNameFilter = ref("");
const companyNameFilter = ref("");
const visitPurposeFilter = ref("");
const hostDepartmentFilter = ref("");
const statusFilter = ref<RegistrationStatus | "">("");
const selectedGuestView = ref<"ALL" | "DEPARTED">("ALL");
const tableFilters = ref({
  guestName: { value: null, matchMode: FilterMatchMode.CONTAINS },
  companyName: { value: null, matchMode: FilterMatchMode.CONTAINS },
  visitPurpose: { value: null, matchMode: FilterMatchMode.CONTAINS },
  hostDepartment: { value: null, matchMode: FilterMatchMode.CONTAINS },
  registrationStatus: { value: null, matchMode: FilterMatchMode.EQUALS },
});
const loading = ref(false);
const errorMessage = ref("");
const selectedGuestVisitId = ref<number | null>(null);
const detailsVisible = ref(false);
const sortField = ref("id");
const sortOrder = ref(-1);
const pageFirst = ref(0);
const lastRange = ref({ first: 0, last: 100 });
let requestId = 0;
let searchTimer: ReturnType<typeof setTimeout> | undefined;

const statusOptions = computed(() => [
  { label: t("admin_guests_status_draft"), value: "DRAFT" },
  { label: t("admin_guests_status_completed"), value: "COMPLETED" },
  { label: t("admin_guests_status_cancelled"), value: "CANCELLED" },
]);

const guestViewOptions = computed(() => [
  { label: t("admin_guests_all"), value: "ALL" },
  { label: t("admin_guests_departed"), value: "DEPARTED" },
]);

const toolbarItems = computed(() => [
  {
    label: t("admin_guests_print"),
    icon: "pi pi-print",
    command: () => window.print(),
  },
  {
    label: t("admin_guests_clear_filters"),
    icon: "pi pi-filter-slash",
    command: clearFilters,
  },
]);

async function loadGuests(first = 0, last = 100) {
  const currentRequestId = ++requestId;
  const limit = Math.max(1, last - first);
  loading.value = true;
  errorMessage.value = "";
  lastRange.value = { first, last };

  const searchParams = new URLSearchParams({
    offset: String(first),
    limit: String(limit),
    sortField: sortField.value,
    sortOrder: sortOrder.value === 1 ? "ASC" : "DESC",
  });
  const optionalParams = {
    guestName: guestNameFilter.value.trim(),
    companyName: companyNameFilter.value.trim(),
    visitPurpose: visitPurposeFilter.value.trim(),
    hostDepartment: hostDepartmentFilter.value.trim(),
    status: statusFilter.value,
    departed: selectedGuestView.value === "DEPARTED" ? "true" : "false",
  };
  Object.entries(optionalParams).forEach(([key, value]) => {
    if (value) searchParams.set(key, value);
  });

  try {
    const response = await api
      .get(`guest-visits/admin/list?${searchParams.toString()}`)
      .json<AdminGuestPage>();
    if (currentRequestId !== requestId) return;

    guests.value = response.data;
    totalRecords.value = response.total;
  } catch {
    if (currentRequestId === requestId)
      errorMessage.value = t("admin_guests_load_error");
    toast.add({ severity: 'error', summary: t('toast_error'), detail: t('admin_guests_load_error'), life: 7000 });
  } finally {
    if (currentRequestId === requestId) loading.value = false;
  }
}

function resetAndLoad() {
  pageFirst.value = 0;
  guests.value = [];
  void loadGuests(0, 100);
}
function changeGuestView() {
  statusFilter.value = "";
  resetAndLoad();
}
function clearFilters() {
  guestNameFilter.value = "";
  companyNameFilter.value = "";
  visitPurposeFilter.value = "";
  hostDepartmentFilter.value = "";
  statusFilter.value = "";
  resetAndLoad();
}
function onColumnFilterInput() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(resetAndLoad, 350);
}
function onPage(event: PageEvent) {
  pageFirst.value = event.first;
  void loadGuests(event.first, event.first + event.rows);
}
function onSort(event: SortEvent) {
  if (typeof event.sortField === "string") sortField.value = event.sortField;
  sortOrder.value = event.sortOrder ?? -1;
  resetAndLoad();
}
function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
function getStatusLabel(status: RegistrationStatus) {
  return {
    DRAFT: t("admin_guests_status_draft"),
    COMPLETED: t("admin_guests_status_completed"),
    CANCELLED: t("admin_guests_status_cancelled"),
  }[status];
}
function getLocalizedName(value: { nameHu: string; nameEn: string } | null) {
  if (!value) return "—";
  return locale.value.startsWith("hu") ? value.nameHu : value.nameEn;
}
function getStatusSeverity(status: RegistrationStatus) {
  if (status === "COMPLETED") return "success";
  if (status === "CANCELLED") return "danger";
  return "warn";
}
function showGuestDetails(guestVisitId: number) {
  selectedGuestVisitId.value = guestVisitId;
  detailsVisible.value = true;
}

onMounted(() => void loadGuests());
</script>

<template>
  <Card class="h-full overflow-hidden" :pt="{ body: { class: 'flex h-full flex-col' }, content: { class: 'min-h-0 flex-1 pb-0' } }">
    <template #content>
      <section class="flex h-full min-h-0 flex-col">
    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <DataTable
      class="h-full"
      :value="guests"
      v-model:filters="tableFilters"
      :loading="loading"
      lazy
      :paginator="totalRecords > 100"
      :first="pageFirst"
      :rows="100"
      :total-records="totalRecords"
      scrollable
      scroll-height="flex"
      striped-rows
      removable-sort
      :sort-field="sortField"
      :sort-order="sortOrder"
      data-key="id"
      filter-display="row"
      table-style="width: 100%; min-width: 70rem"
      @page="onPage"
      @sort="onSort"
    >
      <template #header>
        <div
          class="flex flex-row justify-between flex-nowrap"
        >
          <span class="text-xl font-semibold">{{
            t("admin_guests_result_count", { count: totalRecords })
          }}</span>
          <div class="flex flex-wrap items-center gap-2 lg:justify-self-end">
            <SelectButton
              v-model="selectedGuestView"
              :options="guestViewOptions"
              option-label="label"
              option-value="value"
              :allow-empty="false"
              @change="changeGuestView"
            />
            <SplitButton
              :model="toolbarItems"
              :label="t('admin_guests_refresh')"
              icon="pi pi-refresh"
              :loading="loading"
              @click="loadGuests(lastRange.first, lastRange.last)"
            />
          </div>
        </div>
      </template>

      <Column field="id" header="ID" sortable />
      <Column
        field="guestName"
        :header="t('admin_guests_guest')"
        sortable
        sort-field="lastName"
        :show-filter-menu="false"
      >
        <template #body="{ data }">{{
          data ? `${data.lastName} ${data.firstName}` : ""
        }}</template>
        <template #filter>
          <InputText v-model="guestNameFilter" size="small" :placeholder="t('admin_guests_guest')" @input="onColumnFilterInput" />
        </template>
      </Column>
      <Column field="companyName" :header="t('admin_guests_company')" sortable :show-filter-menu="false">
        <template #filter>
          <InputText v-model="companyNameFilter" size="small" :placeholder="t('admin_guests_company')" @input="onColumnFilterInput" />
        </template>
      </Column>
      <Column field="visitPurpose" :header="t('admin_guests_visit_purpose')" :show-filter-menu="false">
        <template #body="{ data }">{{ data ? getLocalizedName(data.visitPurpose) : "" }}</template>
        <template #filter>
          <InputText v-model="visitPurposeFilter" size="small" :placeholder="t('admin_guests_visit_purpose')" @input="onColumnFilterInput" />
        </template>
      </Column>
      <Column field="hostDepartment" :header="t('admin_guests_host_department')" :show-filter-menu="false">
        <template #body="{ data }">{{ data ? getLocalizedName(data.hostDepartment) : "" }}</template>
        <template #filter>
          <InputText v-model="hostDepartmentFilter" size="small" :placeholder="t('admin_guests_host_department')" @input="onColumnFilterInput" />
        </template>
      </Column>
      <Column field="arrivalAt" :header="t('admin_guests_arrival')" sortable>
        <template #body="{ data }">{{ data ? formatDate(data.arrivalAt) : "" }}</template>
      </Column>
      <Column
        v-if="selectedGuestView === 'DEPARTED'"
        field="checkedOutAt"
        :header="t('admin_guests_departure')"
        sortable
      >
        <template #body="{ data }">{{ data ? formatDate(data.checkedOutAt) : "" }}</template>
      </Column>
      <Column
        v-if="selectedGuestView === 'ALL'"
        field="registrationStatus"
        :header="t('admin_guests_status')"
        sortable
        :show-filter-menu="false"
      >
        <template #body="{ data }">
          <Tag v-if="data" :value="getStatusLabel(data.registrationStatus)" :severity="getStatusSeverity(data.registrationStatus)" />
        </template>
        <template #filter>
          <Select v-model="statusFilter" :options="statusOptions" option-label="label" option-value="value" :placeholder="t('admin_guests_status')" size="small" show-clear @change="resetAndLoad" />
        </template>
      </Column>
      <Column :header="t('admin_guests_actions')" :exportable="false">
        <template #body="{ data }">
          <Button
            v-if="data"
            icon="pi pi-pencil"
            icon-pos="left"
            :label="t('porta_edit')"
            severity="secondary"
            size="small"
            outlined
            @click="showGuestDetails(data.id)"
          />
        </template>
      </Column>
      <template #empty>{{ t("admin_guests_empty") }}</template>
    </DataTable>
    <GuestDetailsDialog
      v-model:visible="detailsVisible"
      :guest-visit-id="selectedGuestVisitId"
      @saved="loadGuests(lastRange.first, lastRange.last)"
    />
      </section>
    </template>
  </Card>
</template>
