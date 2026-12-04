<script setup lang="ts">
import { useToast } from "primevue/usetoast";
const toast = useToast();
import {
  Button,
  Card,
  Chip,
  DatePicker,
  Fieldset,
  FloatLabel,
  InputText,
  Message,
  Select,
  SelectButton,
} from "primevue";
import { computed, onMounted, ref, watch } from "vue";
import { HTTPError } from "ky";
import InputChips from "primevue/inputchips";
import { isDemo } from "../../shared/demo";

import { api } from "../../shared/utils/api";
import type {
  CreatedGuestVisit,
  GuestVisitFormData,
  HostDepartment,
  VisitPurpose,
} from "../types/guest-registration";
import { useI18n } from "vue-i18n";
import HostPersonSelect from "../components/HostPersonSelect.vue";
import { useSysApiStore } from "../../stores/sysapi/sys-api-store";
import { findHostDepartmentId } from "../utils/host-department";
import type { Person } from "../../stores/sysapi/types/sys-api";

type Requirement = "parking" | "workwear";
type FactoryAccess = "none" | "visitorCorridor" | "plantAccess";
const selectedHostPerson = ref<Person | null>(null);
const sysApiStore = useSysApiStore();

function selectHostPerson(person: Person | null) {
  selectedHostPerson.value = person;
  form.value.phoneNumber = person
    ? isDemo
      ? "+36 20 000 0000"
      : (person.Phone?.trim() ?? "")
    : "";
}
const visitPurposes = ref<VisitPurpose[]>([]);
const hostDepartments = ref<HostDepartment[]>([]);
const loadingOptions = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const successMessage = ref("");
const guestNames = ref<string[]>([]);
const { t, locale } = useI18n();
const localizedOptionLabel = computed(() =>
  locale.value.startsWith("hu") ? "nameHu" : "nameEn",
);
const requirementOptions = computed(
  () =>
    [
      { name: t("parking"), value: "parking" },
      { name: t("workwear"), value: "workwear" },
    ] satisfies Array<{ name: string; value: Requirement }>,
);
const factoryAccessOptions = computed(
  () =>
    [
      { name: t("no_factory_access"), value: "none" },
      { name: t("visitor_corridor"), value: "visitorCorridor" },
      { name: t("entry"), value: "plantAccess" },
    ] satisfies Array<{ name: string; value: FactoryAccess }>,
);

function getNextWholeHour(): Date {
  const date = new Date();

  date.setMinutes(0, 0, 0);
  date.setHours(date.getHours() + 1);

  return date;
}

function createEmptyForm(): GuestVisitFormData {
  const arrivalAt = getNextWholeHour();

  return {
    lastName: "",
    firstName: "",
    companyName: "",
    phoneNumber: "",
    visitPurposeId: null,
    hostDepartmentId: null,
    arrivalAt,
    departureAt: new Date(arrivalAt.getTime() + 60 * 60 * 1000),
    requiresParking: false,
    licensePlate: "",
    requiresWorkwear: false,
    requiresPlantAccess: false,
    requiresVisitorCorridor: false,
  };
}

const form = ref<GuestVisitFormData>(createEmptyForm());
const hostDepartmentName = computed(() => {
  const department = hostDepartments.value.find(item => item.id === form.value.hostDepartmentId);
  return department ? department[localizedOptionLabel.value] : '';
});


watch(
  () => [selectedHostPerson.value, sysApiStore.departments, hostDepartments.value] as const,
  ([person, departments, hosts]) => {
    form.value.hostDepartmentId = findHostDepartmentId(person, departments, hosts);
  },
);


const selectedRequirements = computed<Requirement[]>({
  get: () => [
    ...(form.value.requiresParking ? (["parking"] as const) : []),
    ...(form.value.requiresWorkwear ? (["workwear"] as const) : []),
  ],
  set: (values) => {
    form.value.requiresParking = values.includes("parking");
    form.value.requiresWorkwear = values.includes("workwear");
  },
});

const selectedFactoryAccess = computed<FactoryAccess>({
  get: () => {
    if (form.value.requiresPlantAccess) return "plantAccess";
    if (form.value.requiresVisitorCorridor) return "visitorCorridor";
    return "none";
  },
  set: (value) => {
    form.value.requiresVisitorCorridor = value === "visitorCorridor";
    form.value.requiresPlantAccess = value === "plantAccess";
  },
});

async function loadOptions() {
  loadingOptions.value = true;
  errorMessage.value = "";

  try {
    const [loadedVisitPurposes, loadedHostDepartments] = await Promise.all([
      api.get("visit-purposes").json<VisitPurpose[]>(),
      api.get("host-departments").json<HostDepartment[]>(),
    ]);

    visitPurposes.value = loadedVisitPurposes;
    hostDepartments.value = loadedHostDepartments;
  } catch {
    errorMessage.value =
      "Nem sikerült betölteni a látogatási célokat és a fogadó osztályokat.";
  } finally {
    loadingOptions.value = false;
  }
}
function adjustDeparture() {
  const arrivalAt = form.value.arrivalAt;
  if (!arrivalAt) return;

  form.value.departureAt = new Date(
    arrivalAt.getTime() + 60 * 60 * 1000,
  );
}

async function submitForm() {
  errorMessage.value = "";
  successMessage.value = "";

  if (
    guestNames.value.length === 0 ||
    !form.value.companyName.trim() ||
    !form.value.arrivalAt ||
    form.value.visitPurposeId === null ||
    form.value.hostDepartmentId === null
  ) {
    errorMessage.value = "Tölts ki minden kötelező mezőt.";
    return;
  }

  if (guestNames.value.some((name) => name.trim().split(/\s+/).length < 2)) {
    errorMessage.value =
      "Minden vendégnél add meg a teljes nevet, majd nyomj Entert.";
    return;
  }

  if (
    form.value.departureAt &&
    form.value.departureAt.getTime() < form.value.arrivalAt.getTime()
  ) {
    errorMessage.value = "A távozás nem lehet korábbi az érkezésnél.";
    return;
  }

  saving.value = true;

  try {
    const result = await api
      .post("guest-visits/bulk", {
        json: {
          names: guestNames.value.map((name) => name.trim()),
          companyName: form.value.companyName.trim(),
          phoneNumber: form.value.phoneNumber.trim(),
          hostPersonName: selectedHostPerson.value?.Name.trim() || undefined,
          hostPersonId: selectedHostPerson.value?.ID,
          arrivalAt: form.value.arrivalAt.toISOString(),
          departureAt: form.value.departureAt.toISOString(),
          visitPurposeId: form.value.visitPurposeId,
          hostDepartmentId: form.value.hostDepartmentId,
          requiresWorkwear: form.value.requiresWorkwear,
          requiresParking: form.value.requiresParking,
          licensePlate: form.value.requiresParking
            ? form.value.licensePlate.trim() || undefined
            : undefined,
          requiresPlantAccess: form.value.requiresPlantAccess,
          requiresVisitorCorridor: form.value.requiresVisitorCorridor,
        },
      })
      .json<{ count: number; guestVisits: CreatedGuestVisit[] }>();

    successMessage.value = t('toast_guests_created', { count: result.count });
    toast.add({ severity: 'success', summary: t('toast_success'), detail: successMessage.value, life: 4000 });
    guestNames.value = [];
    selectedHostPerson.value = null;
    form.value = createEmptyForm();
  } catch (error) {
    if (error instanceof HTTPError) {
      const response = (error.data ?? {}) as { message?: string | string[] };

      errorMessage.value = Array.isArray(response.message)
        ? response.message.join(" ")
        : (response.message ?? "A vendég mentése sikertelen.");
    } else {
      errorMessage.value = "Nem sikerült kapcsolódni a szerverhez.";
    }
    toast.add({ severity: 'error', summary: t('toast_error'), detail: errorMessage.value, life: 7000 });
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  void loadOptions();
});
</script>

<template>
  <form @submit.prevent="submitForm">
    <Card class="w-full h-fit p-3" :pt="{ body: { class: 'h-full grow' } }">
      <template #header>
        <p class="text-center text-xl font-semibold">
          {{ t("guestregister") }}
        </p>
      </template>
      <template #content>
        <Message v-if="errorMessage" severity="error">
          {{ errorMessage }}
        </Message>
        <Message v-if="successMessage" severity="success">
          {{ successMessage }}
        </Message>

        <div
          class="mx-auto grid w-full grid-cols-1 gap-4 md:w-1/2 md:grid-cols-2"
        >
          <Fieldset class="w-full pt-4" :legend="t('guestdatas')">
            <div class="grid gap-5">
              <label for="guestNames" class="grid gap-2">
                <span>
                  {{ locale.startsWith("hu") ? "Név" : "Name" }}
                  <span class="required">*</span>
                </span>
                <InputChips
                  v-model="guestNames"
                  class="guest-name-input"
                  input-id="guestNames"
                  :placeholder="
                    locale.startsWith('hu')
                      ? 'Írd be a teljes nevet, majd nyomj Entert'
                      : 'Enter the full name, then press Enter'
                  "
                  :allow-duplicate="false"
                  add-on-blur
                  fluid
                >
                  <template #chip="{ value }">
                    <Chip
                      :label="value"
                      class="guest-name-chip"
                      removable
                      @remove="guestNames = guestNames.filter((name) => name !== value)"
                    />
                  </template>
                </InputChips>
          </label>

              <FloatLabel>
                <InputText id="companyName" v-model="form.companyName" fluid />
                <label for="companyName">
                  {{ t("companyname") }} <span class="required">*</span>
                </label>
              </FloatLabel>
            </div>
          </Fieldset>

          <Fieldset class="w-full pt-4" :legend="t(`hostperson`)">
            <div class="grid gap-5">
              <HostPersonSelect
                :model-value="selectedHostPerson"
                @update:model-value="selectHostPerson"
              />
              <Card v-if="selectedHostPerson" class="w-full min-w-0">
                <template #title>
                  <span class="break-words text-base">{{ selectedHostPerson.Name }}</span>
                </template>
                <template #content>
                  <div class="grid gap-4">
                    <div class="grid gap-2">
                      <label for="phoneNumber">
                        {{ t('phonenumber') }}
                      </label>
                      <InputText id="phoneNumber" :model-value="form.phoneNumber" readonly fluid />
                    </div>
                   
                    <div class="grid gap-2">
                      <label for="hostDepartment">
                        {{ t('admin_guests_host_department') }} <span class="required">*</span>
                      </label>
                      <InputText
                        id="hostDepartment"
                        :model-value="hostDepartmentName"
                        :placeholder="t('admin_guests_not_provided')"
                        readonly
                        fluid
                      />
                    </div>
                     <div class="grid gap-2">
                      <label for="visitPurpose">
                        {{ t('admin_guests_visit_purpose') }} <span class="required">*</span>
                      </label>
                      <Select
                        v-model="form.visitPurposeId"
                        input-id="visitPurpose"
                        :options="visitPurposes"
                        :option-label="localizedOptionLabel"
                        option-value="id"
                        :placeholder="t('selectvisitpurpose')"
                        :loading="loadingOptions"
                        filter
                        fluid
                      />
                    </div>
                  </div>
                </template>
              </Card>
            </div>
          </Fieldset>
        </div>

        <div
          class="mx-auto grid w-full grid-cols-1 gap-4 md:w-1/2 xl:grid-cols-2"
        >
          <Fieldset :legend="t('arrived')">
            <DatePicker
              v-model="form.arrivalAt"
              input-id="arrivalAt"
              date-format="yy. mm. dd."
              show-time
              hour-format="24"
              :step-minute="15"
              show-icon
              class="w-full"
              inline
              @update:model-value="adjustDeparture"
            />
          </Fieldset>

          <Fieldset :legend="t('departure')">
            <DatePicker
              v-model="form.departureAt"
              input-id="departureAt"
              date-format="yy. mm. dd."
              show-time
              hour-format="24"
              :step-minute="15"
              show-icon
              class="w-full"
              inline
            />
          </Fieldset>
        </div>

        <Fieldset
          class="mx-auto w-full md:w-1/2"
          :legend="t('factory_access')"
        >
          <div class="flex flex-wrap justify-center gap-2">
            <SelectButton
              v-model="selectedFactoryAccess"
              :options="factoryAccessOptions"
              option-label="name"
              option-value="value"
              :allow-empty="false"
              class="max-sm:!grid max-sm:w-full max-sm:grid-cols-1 max-sm:gap-2 max-sm:[&_.p-togglebutton]:min-w-0 max-sm:[&_.p-togglebutton]:w-full max-sm:[&_.p-togglebutton]:!rounded-md max-sm:[&_.p-togglebutton]:px-2 max-sm:[&_.p-togglebutton]:text-sm"
            />

          </div>
        </Fieldset>

        <Fieldset class="mx-auto w-full md:w-1/2" :legend="t('addreq')">
          <div class="flex justify-center">
            <SelectButton
              v-model="selectedRequirements"
              :options="requirementOptions"
              option-label="name"
              option-value="value"
              multiple
              class="max-sm:!grid max-sm:w-full max-sm:grid-cols-2 max-sm:gap-2 max-sm:[&_.p-togglebutton]:min-w-0 max-sm:[&_.p-togglebutton]:w-full max-sm:[&_.p-togglebutton]:!rounded-md max-sm:[&_.p-togglebutton]:px-2 max-sm:[&_.p-togglebutton]:text-sm"
            />
          </div>

          <div
            v-if="form.requiresParking"
            class="field flex w-full flex-col items-center gap-2 pt-4"
          >
            <label for="licensePlate">
              {{ t("plate") }}
            </label>

            <InputText
              id="licensePlate"
              v-model="form.licensePlate"
              maxlength="20"
              placeholder="ABC-123"
              autocomplete="off"
            />
          </div>
        </Fieldset>

        <div class="flex justify-center pt-4">
          <Button
            type="submit"
            :label="t('save')"
            icon="pi pi-save"
            :loading="saving"
          />
        </div>
      </template>
    </Card>
  </form>
</template>


<style scoped>
.guest-name-input :deep(.p-inputchips-input) {
  gap: 0.5rem;
}

.guest-name-chip {
  max-width: 100%;
  border: 1px solid var(--p-primary-color, #a52b2f);
  border-radius: 0.75rem;
  padding: 0.4rem 0.75rem;
  background: var(--p-content-background, #ffffff);
  color: var(--p-text-color, #292929);
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.4;
  gap: 0.5rem;
}

.guest-name-chip :deep(.p-chip-label) {
  overflow-wrap: anywhere;
}

.guest-name-chip :deep(.p-chip-remove-icon) {
  flex-shrink: 0;
  color: var(--p-primary-color, #a52b2f);
}
</style>
