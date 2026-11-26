<script setup lang="ts">
import { computed, onMounted } from "vue";
import { Button, Card, Message, Select } from "primevue";
import { useI18n } from "vue-i18n";
import { useSysApiStore } from "../../stores/sysapi/sys-api-store";
import type { Person } from "../../stores/sysapi/types/sys-api";

const model = defineModel<Person | null>({ default: null });
const store = useSysApiStore();
const { t, locale } = useI18n();
const loading = computed(() => store.personsLoading || store.departmentsLoading);
const failed = computed(() => !!(store.personsError || store.departmentsError));
const groups = computed(() => {
  const collator = new Intl.Collator(locale.value);

  const departments = new Map(store.departments.map((department) => [department.ID, department.Name]));
  const grouped = new Map<number, { label: string; items: (Person & { departmentName: string })[] }>();
  for (const person of store.persons) {
    // The upstream TypeCode is identical for employees and technical accounts.
    const normalizedName = person.Name.normalize("NFKD").replace(/\p{M}/gu, "");
    if (/\b(?:technikai|technical)\b/i.test(normalizedName)) continue;
    const label = departments.get(person.DepID) || t("host_person_unknown_department");
    let group = grouped.get(person.DepID);
    if (!group) {
      group = { label, items: [] };
      grouped.set(person.DepID, group);
    }
    group.items.push({ ...person, departmentName: label });
  }
  return [...grouped.values()]
    .map((group) => ({ ...group, items: group.items.sort((a, b) => collator.compare(a.Name, b.Name)) }))
    .sort((a, b) => collator.compare(a.label, b.label));
});

async function loadDirectory() {
  await Promise.allSettled([store.fetchPersons(), store.fetchDepartments()]);
}
onMounted(loadDirectory);
</script>

<template>
  <div class="grid min-w-0 gap-2">
    <label for="hostPerson">{{ t("host_person_select") }}</label>
    <Select
      v-model="model"
      input-id="hostPerson"
      :options="groups"
      :virtual-scroller-options="{ itemSize: 80 }"
      scroll-height="320px"
      option-label="Name"
      option-group-label="label"
      option-group-children="items"
      :filter-fields="['Name', 'Phone', 'departmentName']"
      :placeholder="t('host_person_placeholder')"
      :filter-placeholder="t('host_person_search')"
      :empty-message="t('host_person_empty')"
      :empty-filter-message="t('host_person_no_results')"
      :loading="loading"
      :disabled="loading || failed"
      filter
      show-clear
      fluid
      :pt="{
        overlay: { class: 'max-w-[calc(100vw-2rem)]' },
        option: { class: '!h-20 !p-0' },
        optionGroup: { class: '!h-20 flex items-center' },
      }"
    >
      <template #optiongroup="{ option }">
        <span class="flex min-w-0 items-center gap-2">
          <i class="pi pi-building" aria-hidden="true" /><span class="truncate" :title="option.label">{{ option.label }}</span>
        </span>
      </template>
      <template #option="{ option }">
        <Card class="w-full min-w-0 shadow-none" :pt="{ body: { class: 'p-3' }, content: { class: 'p-0' } }">
          <template #content>
            <div class="grid min-w-0 gap-1">
              <span class="truncate font-semibold" :title="option.Name">{{ option.Name }}</span>
              <span class="flex items-center gap-2 text-sm">
                <i class="pi pi-phone" aria-hidden="true" />
                {{ option.Phone || t('host_person_no_phone') }}
              </span>
            </div>
          </template>
        </Card>
      </template>
      <template #value="{ value, placeholder }">
        <span v-if="value" class="truncate font-semibold" :title="value.Name">{{ value.Name }}</span>
        <span v-else>{{ placeholder }}</span>
      </template>
    </Select>
    <Message v-if="failed" severity="error">
      {{ t("host_person_load_error") }}
      <Button type="button" :label="t('host_person_retry')" text :loading="loading" @click="loadDirectory" />
    </Message>
  </div>
</template>
