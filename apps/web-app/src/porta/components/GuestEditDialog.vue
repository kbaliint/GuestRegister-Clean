<script setup lang="ts">
import { isDemo } from "../../shared/demo";
import CardNumberInput from "./CardNumberInput.vue";
import { useToast } from "primevue/usetoast";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { HTTPError } from "ky";
import {
  Button,
  DatePicker,
  Dialog,
  Fieldset,
  InputText,
  Message,
  Select,
  SelectButton,
} from "primevue";
import { api } from "../../shared/utils/api";
import { pdfAuthHeaders } from "../../shared/utils/pdf-api";
import { useAuthStore } from "../../stores/authstore/auth-store";
const authStore = useAuthStore();
const fullName = ref('');
const cardNumber = ref('');
const sysApiID = ref<number | null>(null);
const canEditLicensePlate = ref(false);

type Requirement =
  | "parking"
  | "workwear"
  | "visitorCorridor"
  | "plantAccess";
interface NamedOption {
  id: number;
  nameHu: string;
  nameEn: string;
}
interface GuestDetails {
  id: number;
  sysApiID: number | null;
  lastName: string;
  firstName: string;
  companyName: string;
  phoneNumber: string;
  hostPersonName: string | null;
  arrivalAt: string;
  departureAt: string | null;
  requiresParking: boolean;
  requiresWorkwear: boolean;
  requiresPlantAccess: boolean;
  requiresVisitorCorridor: boolean;
  licensePlate: string | null;
  cardNumber: string | null;
  visitPurpose: NamedOption;
  hostDepartment: NamedOption;
}
interface EditForm {
  lastName: string;
  firstName: string;
  companyName: string;
  phoneNumber: string;
  hostPersonName: string | null;
  arrivalAt: Date | null;
  departureAt: Date | null;
  visitPurposeId: number | null;
  hostDepartmentId: number | null;
  requiresParking: boolean;
  requiresWorkwear: boolean;
  requiresPlantAccess: boolean;
  requiresVisitorCorridor: boolean;
  licensePlate: string;
}

const props = withDefaults(defineProps<{ visible: boolean; guestVisitId: number | null; admin?: boolean; embedded?: boolean; present?: boolean }>(), { admin: false, embedded: false, present: false });
const emit = defineEmits<{ "update:visible": [value: boolean]; saved: [] }>();
const { t, locale } = useI18n();
const toast = useToast();
const loading = ref(false);
const saving = ref(false);
const loaded = ref(false);
const errorMessage = ref("");
const visitPurposes = ref<NamedOption[]>([]);
const hostDepartments = ref<NamedOption[]>([]);
const form = ref<EditForm>({
  lastName: "",
  firstName: "",
  companyName: "",
  phoneNumber: "",
  hostPersonName: null,
  arrivalAt: null,
  departureAt: null,
  visitPurposeId: null,
  hostDepartmentId: null,
  requiresParking: false,
  requiresWorkwear: false,
  requiresPlantAccess: false,
  requiresVisitorCorridor: false,
  licensePlate: "",
});
const optionLabel = computed(() =>
  locale.value.startsWith("hu") ? "nameHu" : "nameEn",
);
const requirementOptions = computed(() => [
  { name: t("parking"), value: "parking" },
  { name: t("workwear"), value: "workwear" },
]);
const selectedRequirements = computed<Requirement[]>({
  get: () => [
    ...(form.value.requiresParking ? ["parking" as const] : []),
    ...(form.value.requiresWorkwear ? ["workwear" as const] : []),
  ],
  set: (values) => {
    form.value.requiresParking = values.includes("parking");
    form.value.requiresWorkwear = values.includes("workwear");
  },
});
type FactoryAccess = "none" | "visitorCorridor" | "plantAccess";
const factoryAccessOptions = computed(() => [
  { name: t("no_factory_access"), value: "none" },
  { name: t("visitor_corridor"), value: "visitorCorridor" },
  { name: t("entry"), value: "plantAccess" },
]);
const selectedFactoryAccess = computed<FactoryAccess>({
  get: () => form.value.requiresPlantAccess ? "plantAccess"
    : form.value.requiresVisitorCorridor ? "visitorCorridor" : "none",
  set: (value) => {
    form.value.requiresPlantAccess = value === "plantAccess";
    form.value.requiresVisitorCorridor = value === "visitorCorridor";
  },
});

async function load() {
  if (props.guestVisitId === null) return;
  loading.value = true;
  loaded.value = false;
  errorMessage.value = "";
  try {
    const [guest, purposes, departments] = await Promise.all([
      api.get("guest-visits/" + props.guestVisitId).json<GuestDetails>(),
      api.get("visit-purposes").json<NamedOption[]>(),
      api.get("host-departments").json<NamedOption[]>(),
    ]);
    visitPurposes.value = purposes;
    hostDepartments.value = departments;
    form.value = {
      lastName: guest.lastName,
      firstName: guest.firstName,
      companyName: guest.companyName,
      phoneNumber: guest.phoneNumber,
      hostPersonName: guest.hostPersonName ?? null,
      arrivalAt: new Date(guest.arrivalAt),
      departureAt: guest.departureAt ? new Date(guest.departureAt) : null,
      visitPurposeId: guest.visitPurpose.id,
      hostDepartmentId: guest.hostDepartment.id,
      requiresParking: guest.requiresParking,
      requiresWorkwear: guest.requiresWorkwear,
      requiresPlantAccess: guest.requiresPlantAccess,
      requiresVisitorCorridor: guest.requiresVisitorCorridor,
      licensePlate: guest.licensePlate ?? "",
    };
    fullName.value = `${guest.lastName} ${guest.firstName}`.trim();
    cardNumber.value = guest.cardNumber ?? "";
    sysApiID.value = guest.sysApiID ?? null;
    canEditLicensePlate.value = guest.requiresParking || Boolean(guest.licensePlate);
    loaded.value = true;
  } catch {
    errorMessage.value = t("porta_load_guest_error");
    toast.add({ severity: 'error', summary: t('toast_error'), detail: t('porta_load_guest_error'), life: 7000 });
  } finally {
    loading.value = false;
  }
}

async function save() {
  const canEditAll = !props.present && (authStore.user?.roles?.some(role =>
    ['admin', 'superadmin'].includes(role.toLowerCase()),
  ) ?? false);
  const canEditIdentity = authStore.user?.roles?.some(role =>
    ['porta', 'admin', 'superadmin'].includes(role.toLowerCase()),
  ) ?? false;
  if (props.guestVisitId === null || !loaded.value || saving.value || !canEditIdentity) return;
  if (!isDemo && props.present && !/^[0-9]{4}$/.test(cardNumber.value)) {
    errorMessage.value = t('porta_card_number_hint');
    return;
  }
  const nameParts = fullName.value.trim().split(/\s+/);
  if (nameParts.length < 2) {
    errorMessage.value = t('guest_full_name_required');
    return;
  }
  const nameUnchanged = nameParts.join(' ') === `${form.value.lastName} ${form.value.firstName}`.trim().replace(/\s+/g, ' ');
  if (canEditAll && (!form.value.arrivalAt || !form.value.visitPurposeId || !form.value.hostDepartmentId)) return;
  saving.value = true;
  errorMessage.value = "";
  try {
    const identity = {
      lastName: nameUnchanged ? form.value.lastName : nameParts[0],
      firstName: nameUnchanged ? form.value.firstName : nameParts.slice(1).join(' '),
      companyName: form.value.companyName.trim(),
    };
    await api.patch("guest-visits/" + (canEditAll ? "admin/" : "") + props.guestVisitId + (props.present ? "/present" : ""), {
      headers: canEditAll || props.present ? await pdfAuthHeaders() : undefined,
      json: canEditAll ? {
        ...form.value,
        ...identity,
        hostPersonName: form.value.hostPersonName?.trim() || null,
        arrivalAt: form.value.arrivalAt!.toISOString(),
        departureAt: form.value.departureAt?.toISOString() ?? null,
        licensePlate: form.value.requiresParking ? form.value.licensePlate.trim() : null,
      } : { ...identity, ...(!props.present || canEditLicensePlate.value ? { licensePlate: form.value.licensePlate.trim() || null } : {}), ...(!isDemo && props.present ? { cardNumber: cardNumber.value } : {}) },
    });
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('porta_update_success'), life: 4000 });
    emit("saved");
    if (!props.embedded) emit("update:visible", false);
  } catch (error) {
    if (error instanceof HTTPError) {
      const response = error.data as { message?: string | string[] } | undefined;
      errorMessage.value = Array.isArray(response?.message)
        ? response.message.join(" ")
        : (response?.message ?? t("porta_update_guest_error"));
    } else {
      errorMessage.value = t("porta_server_error");
    }
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    saving.value = false;
  }
}

watch(
  () => [props.visible, props.guestVisitId] as const,
  ([visible]) => {
    if (visible) void load();
  },
  { immediate: true },
);
</script>

<template>
  <component
    :is="embedded ? 'div' : Dialog"
    v-bind="embedded ? {} : { visible, modal: true, header: t('porta_edit_guest') }"
    :class="embedded ? 'w-full' : 'w-full max-w-4xl'"
    @update:visible="emit(`update:visible`, $event)"
  >
    <Message v-if="errorMessage" severity="error" class="mb-3">{{
      errorMessage
    }}</Message>
    <div v-if="!loading && loaded" class="grid grid-cols-1 gap-5 md:grid-cols-2">
      <Fieldset :legend="t(`guestdatas`)">
        <div class="grid gap-4">
          <label>
            {{ t('admin_guests_name') }} *
            <InputText v-model="fullName" :disabled="!authStore.user?.roles?.some(role => ['porta', 'admin', 'superadmin'].includes(role.toLowerCase()))" maxlength="201" fluid />
          </label>
          <label
            >{{ t(`companyname`) }} *<InputText
              v-model="form.companyName"
              :disabled="!authStore.user?.roles?.some(role => ['porta', 'admin', 'superadmin'].includes(role.toLowerCase()))"
              fluid
          /></label>
          <label v-if="present && !isDemo">
            {{ t('porta_card_number') }} *
            <CardNumberInput v-model="cardNumber" :aria-invalid="!/^[0-9]{4}$/.test(cardNumber)" :disabled="!authStore.user?.roles?.some(role => ['porta', 'admin', 'superadmin'].includes(role.toLowerCase()))" fluid />
          </label>
          <label v-if="admin && !isDemo">
            sysApiID
            <InputText :model-value="sysApiID == null ? '—' : String(sysApiID)" readonly fluid />
          </label>
        </div>
      </Fieldset>
      <Fieldset :legend="t(`hostperson`)">
        <div class="grid gap-4">
          <label>
            {{ t('host_person_select') }}
            <InputText v-model="form.hostPersonName" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))" maxlength="200" fluid />
          </label>
          <label>
            {{ t('admin_guests_host_phone') }}
            <InputText v-model="form.phoneNumber" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))" fluid />
          </label>
          <Select
            v-model="form.visitPurposeId" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))"
            :options="visitPurposes"
            :option-label="optionLabel"
            option-value="id"
            :placeholder="t(`selectvisitpurpose`)"
            filter
            fluid
          />
          <Select
            v-model="form.hostDepartmentId" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))"
            :options="hostDepartments"
            :option-label="optionLabel"
            option-value="id"
            :placeholder="t(`selecthostdepartment`)"
            filter
            fluid
          />
          <label
            >{{ t(`arrived`) }} *<DatePicker
              v-model="form.arrivalAt" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))"
              show-time
              hour-format="24"
              show-icon
              fluid
          /></label>
          <label
            >{{ t(`departure`)
            }}<DatePicker
              v-model="form.departureAt" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))"
              show-time
              hour-format="24"
              show-icon
              fluid
          /></label>
        </div>
      </Fieldset>
      <Fieldset class="md:col-span-2" :legend="t(`addreq`)">
        <div class="flex justify-center">
          <SelectButton
            v-model="selectedRequirements" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))"
            :options="requirementOptions"
            option-label="name"
            option-value="value"
            multiple
            class="max-sm:!grid max-sm:w-full max-sm:grid-cols-2 max-sm:gap-2 max-sm:[&_.p-togglebutton]:min-w-0 max-sm:[&_.p-togglebutton]:w-full max-sm:[&_.p-togglebutton]:!rounded-md max-sm:[&_.p-togglebutton]:px-2 max-sm:[&_.p-togglebutton]:text-sm"
          />
          <label>{{ t('factory_access') }}</label>
          <SelectButton v-model="selectedFactoryAccess" :options="factoryAccessOptions" option-label="name" option-value="value" :allow-empty="false" :disabled="present || !authStore.user?.roles?.some(role => ['admin', 'superadmin'].includes(role.toLowerCase()))" class="max-sm:!grid max-sm:w-full max-sm:grid-cols-1 max-sm:gap-2 max-sm:[&_.p-togglebutton]:min-w-0 max-sm:[&_.p-togglebutton]:w-full max-sm:[&_.p-togglebutton]:!rounded-md max-sm:[&_.p-togglebutton]:px-2 max-sm:[&_.p-togglebutton]:text-sm" />

        </div>
        <label
          v-if="present ? canEditLicensePlate : form.requiresParking"
          class="mx-auto mt-4 flex max-w-sm flex-col"
        >
          {{ t(`plate`) }}<InputText
            v-model="form.licensePlate" :disabled="!authStore.user?.roles?.some(role => ['porta', 'admin', 'superadmin'].includes(role.toLowerCase()))"
            maxlength="20"
            fluid
          />
        </label>
      </Fieldset>
    </div>
    <div class="mt-5 flex justify-end gap-2">
      <Button
        :label="t(`porta_cancel_edit`)"
        severity="secondary"
        outlined
        :disabled="saving || loading"
        @click="embedded ? load() : emit(`update:visible`, false)"
      />
      <Button
        :label="t(`save`)"
        icon="pi pi-save"
        :loading="saving"
        :disabled="loading || !loaded || (!isDemo && present && !/^[0-9]{4}$/.test(cardNumber)) || !authStore.user?.roles?.some(role => ['porta', 'admin', 'superadmin'].includes(role.toLowerCase()))"
        @click="save"
      />
    </div>
  </component>
</template>
