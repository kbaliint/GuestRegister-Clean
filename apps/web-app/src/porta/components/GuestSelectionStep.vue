<script setup lang="ts">
import { isDemo } from "../../shared/demo";
import { useToast } from "primevue/usetoast";
import Divider from "primevue/divider";
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "primevue/button";
import Card from "primevue/card";
import Column from "primevue/column";
import DataTable from "primevue/datatable";
import IconField from "primevue/iconfield";
import InputIcon from "primevue/inputicon";
import InputText from "primevue/inputtext";
import Message from "primevue/message";
import SelectButton from "primevue/selectbutton";
import { useConfirm } from "primevue/useconfirm";

import { api } from "../../shared/utils/api";
import { pdfAuthHeaders } from "../../shared/utils/pdf-api";
import GuestEditDialog from "./GuestEditDialog.vue";

interface GuestVisit {
  id: number;
  sysApiID: number | null;
  lastName: string;
  firstName: string;
  companyName: string;
  hostPersonName: string | null;
  arrivalAt: string;
  createdAt: string;
  departureAt: string | null;
  checkedOutAt: string | null;
  cardNumber: string | null;
  registrationStatus: "DRAFT" | "COMPLETED" | "CANCELLED";
  visitPurpose: { nameHu: string; nameEn: string } | null;
  hostDepartment: { nameHu: string; nameEn: string } | null;
}

const { t, locale } = useI18n();
const toast = useToast();
const confirm = useConfirm();

const props = defineProps<{
  refreshKey: number;
}>();

const emit = defineEmits<{
  selected: [guestVisitId: number];
}>();

const guests = ref<GuestVisit[]>([]);
const selectedGuest = ref<GuestVisit | null>(null);
const search = ref("");
const loading = ref(false);
const errorMessage = ref("");
const editDialogVisible = ref(false);
const editingGuestId = ref<number | null>(null);
const checkingOutId = ref<number | null>(null);
const cancellingId = ref<number | null>(null);
const selectedStatus = ref<"ARRIVING" | "PRESENT">("ARRIVING");

const statusOptions = computed(() => [
  { label: t("porta_arriving_guests"), value: "ARRIVING" },
  { label: t("porta_present_guests"), value: "PRESENT" },
]);

function changeStatusView() {
  selectedGuest.value = null;
}

function matchesSearch(guest: GuestVisit, value: string) {
  const searchableText = [
    guest.lastName,
    guest.firstName,
    guest.companyName,
    !isDemo ? guest.cardNumber : null,
    guest.hostPersonName,
    guest.visitPurpose?.nameHu,
    guest.visitPurpose?.nameEn,
    guest.hostDepartment?.nameHu,
    guest.hostDepartment?.nameEn,
  ]
    .join(" ")
    .toLocaleLowerCase("hu");

  return !value || searchableText.includes(value);
}

const normalizedSearch = computed(() =>
  search.value.trim().toLocaleLowerCase("hu")
);

const arrivingGuests = computed(() =>
  guests.value
    .filter(
      (guest) =>
        guest.registrationStatus === "DRAFT" &&
        matchesSearch(guest, normalizedSearch.value)
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
);

const presentGuests = computed(() =>
  guests.value.filter(
    (guest) =>
      guest.registrationStatus === "COMPLETED" &&
      guest.checkedOutAt === null &&
      matchesSearch(guest, normalizedSearch.value)
  )
);
/*
 * Későbbi adminfelületi használatra megtartva:
 *
 * const departedGuests = computed(() =>
 *   guests.value.filter(
 *     (guest) =>
 *       guest.registrationStatus === "COMPLETED" &&
 *       guest.checkedOutAt !== null &&
 *       matchesSearch(guest, normalizedSearch.value)
 *   )
 * );
 */

function getLocalizedName(value: { nameHu: string; nameEn: string } | null) {
  if (!value) {
    return "—";
  }

  return locale.value.startsWith("hu") ? value.nameHu : value.nameEn;
}

function formatDate(value: string | null) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

async function loadGuests() {
  loading.value = true;
  errorMessage.value = "";

  try {
    guests.value = await api.get("guest-visits").json<GuestVisit[]>();
  } catch {
    errorMessage.value = t("porta_load_guests_error");
    toast.add({ severity: 'error', summary: t('toast_error'), detail: t('porta_load_guests_error'), life: 7000 });
  } finally {
    loading.value = false;
  }
}

function openEditGuest(id: number) {
  editingGuestId.value = id;
  editDialogVisible.value = true;
}

function handleGuestSaved() {
  void loadGuests();
}

function confirmCancelArrival(guest: GuestVisit) {
  confirm.require({
    header: t('porta_cancel_arrival'),
    message: t('porta_cancel_arrival_confirmation', { name: `${guest.lastName} ${guest.firstName}` }),
    icon: 'pi pi-exclamation-triangle',
    rejectLabel: t('porta_cancel_edit'),
    rejectClass: 'p-button-secondary',
    acceptLabel: t('porta_cancel_arrival'),
    acceptClass: 'p-button-danger',
    accept: () => void cancelArrival(guest.id),
  });
}

async function cancelArrival(id: number) {
  if (cancellingId.value !== null) return;
  cancellingId.value = id;
  errorMessage.value = '';
  try {
    await api.patch(`guest-visits/${id}/cancel`);
    guests.value = guests.value.filter(guest => guest.id !== id);
    if (selectedGuest.value?.id === id) selectedGuest.value = null;
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('porta_delete_success'), life: 4000 });
    await loadGuests();
  } catch {
    errorMessage.value = t('porta_cancel_arrival_error');
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    cancellingId.value = null;
  }
}

function confirmCheckOut(guest: GuestVisit) {
  confirm.require({
    header: t("porta_checkout"),
    message: t("porta_checkout_confirmation", {
      name: `${guest.lastName} ${guest.firstName}`,
    }),
    icon: "pi pi-exclamation-triangle",
    rejectLabel: t("porta_checkout_cancel"),
    rejectClass: "p-button-secondary",
    acceptLabel: t("porta_checkout_accept"),
    acceptClass: "p-button-primary",
    accept: () => void checkOutGuest(guest.id),
  });
}

async function checkOutGuest(id: number) {
  if (checkingOutId.value !== null) return;
  checkingOutId.value = id;
  errorMessage.value = "";

  try {
    await api.patch(`guest-visits/${id}/check-out`, { headers: await pdfAuthHeaders() });
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('porta_checkout_success'), life: 4000 });
    await loadGuests();
  } catch {
    errorMessage.value = t("porta_checkout_error");
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    checkingOutId.value = null;
  }
}

function continueWithGuest() {
  if (selectedGuest.value && cancellingId.value === null) {
    emit("selected", selectedGuest.value.id);
  }
}

onMounted(() => {
  void loadGuests();
});

watch(
  () => props.refreshKey,
  () => void loadGuests()
);
</script>

<template>
  <section class="h-full min-h-0 w-full">
    <Card
      class="h-full w-full overflow-hidden"
      :pt="{
        body: { class: 'flex h-full flex-col' },
        content: {
          class: 'flex h-full min-h-0 flex-1 flex-col overflow-hidden pb-0',
        },
      }"
    >
      <template #title>
        <div
          v-if="$slots.workflow"
          class="mb-4"
        >
          <slot name="workflow" />
          <Divider />
        </div>

        <div
          class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
        >
          <span>{{
            selectedStatus === "ARRIVING"
              ? t("porta_arriving_guests")
              : t("porta_present_guests")
          }}</span>

          <div
            class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3"
          >
            <SelectButton
              v-model="selectedStatus"
              :options="statusOptions"
              option-label="label"
              option-value="value"
              :allow-empty="false"
              class="w-full sm:w-auto"
              @change="changeStatusView"
            />

            <IconField class="w-full sm:w-auto">
              <InputIcon>
                <i class="pi pi-search" />
              </InputIcon>

              <InputText
                v-model="search"
                :placeholder="t('porta_search')"
                class="w-full"
              />
            </IconField>

            <Button
              :label="t('porta_refresh')"
              icon="pi pi-refresh"
              :loading="loading"
              @click="loadGuests"
            />
          </div>
        </div>
      </template>

      <template #content>
        <Message v-if="errorMessage" severity="error" class="mt-3">
          {{ errorMessage }}
        </Message>

        <GuestEditDialog
          v-model:visible="editDialogVisible"
          :guest-visit-id="editingGuestId"
          :present="selectedStatus === 'PRESENT'"
          @saved="handleGuestSaved"
        />

        <DataTable
          v-if="selectedStatus === 'ARRIVING'"
          class="min-h-0 flex-1"
          v-model:selection="selectedGuest"
          :value="arrivingGuests"
          :loading="loading"
          selection-mode="single"
          data-key="id"
          scrollable
          scroll-height="flex"
          table-style="min-width: 52rem"
        >
          <Column selection-mode="single" />

          <Column field="id" header="ID" />

          <Column :header="t('porta_guest')">
            <template #body="{ data }">
              {{ data.lastName }} {{ data.firstName }}
            </template>
          </Column>

          <Column field="companyName" :header="t('porta_company')" />
          <Column field="hostPersonName" :header="t('host_person_select')">
            <template #body="{ data }">{{ data.hostPersonName || '—' }}</template>
          </Column>

          <Column :header="t('visitdestination')">
            <template #body="{ data }">
              {{ getLocalizedName(data.visitPurpose) }}
            </template>
          </Column>

          <Column :header="t('hostgroup')">
            <template #body="{ data }">
              {{ getLocalizedName(data.hostDepartment) }}
            </template>
          </Column>

          <Column :header="t('porta_edit')">
            <template #body="{ data }">
              <Button
                :label="t('porta_edit')"
                icon="pi pi-pencil"
                severity="secondary"
                size="small"
                @click="openEditGuest(data.id)"
              />
            </template>
          </Column>

          <Column
            :header="t('porta_cancel_arrival')"
            class="w-24 text-center"
            header-class="[&_.p-datatable-column-header-content]:justify-center"
          >
            <template #body="{ data }">
              <Button
                icon="pi pi-times"
                :aria-label="t('porta_cancel_arrival_label', { name: `${data.lastName} ${data.firstName}` })"
                :loading="cancellingId === data.id"
                :disabled="cancellingId !== null"
                @click.stop="confirmCancelArrival(data)"
              />
            </template>
          </Column>

          <template #empty>
            {{ t("porta_no_arriving") }}
          </template>
        </DataTable>

        <DataTable
          v-else
          class="min-h-0 flex-1"
          :value="presentGuests"
          :loading="loading"
          size="small"
          scrollable
          scroll-height="flex"
          table-style="min-width: 46rem"
        >
          <Column field="id" header="ID" />
          <Column :header="t('porta_guest')">
            <template #body="{ data }">
              {{ data.lastName }} {{ data.firstName }}
            </template>
          </Column>
          <Column field="companyName" :header="t('porta_company')" />
          <Column field="hostPersonName" :header="t('host_person_select')">
            <template #body="{ data }">{{ data.hostPersonName || '—' }}</template>
          </Column>
          <Column :header="t('hostgroup')">
            <template #body="{ data }">
              {{ getLocalizedName(data.hostDepartment) }}
            </template>
          </Column>
          <Column :header="t('departure')">
            <template #body="{ data }">
              {{ formatDate(data.departureAt) }}
            </template>
          </Column>
          <Column :header="t('porta_edit')">
            <template #body="{ data }">
              <Button :label="t('porta_edit')" icon="pi pi-pencil" severity="secondary" size="small" @click="openEditGuest(data.id)" />
            </template>
          </Column>
          <Column :header="t('porta_checkout')" class="w-24 text-center">
            <template #body="{ data }">
              <Button
                icon="pi pi-times"
                :aria-label="t('porta_checkout')"
                :loading="checkingOutId === data.id"
                @click="confirmCheckOut(data)"
              />
            </template>
          </Column>
          <template #empty>{{ t("porta_no_present") }}</template>
        </DataTable>

        <!--
          Későbbi adminfelületi használatra megtartott távozottvendég-táblázat:

          <Card>
            <template #title>{{ t("porta_departed_guests") }}</template>
            <template #content>
              <DataTable
                :value="departedGuests"
                :loading="loading"
                paginator
                :rows="10"
                size="small"
              >
                <Column field="id" header="ID" />
                <Column :header="t("porta_guest")">
                  <template #body="{ data }">
                    {{ data.lastName }} {{ data.firstName }}
                  </template>
                </Column>
                <Column field="companyName" :header="t("porta_company")" />
                <Column :header="t("hostgroup")">
                  <template #body="{ data }">
                    {{ getLocalizedName(data.hostDepartment) }}
                  </template>
                </Column>
                <Column :header="t("porta_departed_at")">
                  <template #body="{ data }">
                    {{ formatDate(data.checkedOutAt) }}
                  </template>
                </Column>
                <template #empty>{{ t("porta_no_departed") }}</template>
              </DataTable>
            </template>
          </Card>
        -->
        <div
          v-if="selectedStatus === 'ARRIVING'"
          class="mt-3 flex shrink-0 justify-stretch sm:justify-end"
        >
          <Button
            :label="t('porta_continue_declarations')"
            icon="pi pi-arrow-right"
            icon-pos="right"
            :disabled="selectedGuest === null"
            class="w-full sm:w-auto"
            @click="continueWithGuest"
          />
        </div>
      </template>
    </Card>
  </section>
</template>
