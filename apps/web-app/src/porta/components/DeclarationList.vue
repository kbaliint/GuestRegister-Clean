<script setup lang="ts">
import Divider from "primevue/divider";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { Card, Checkbox, Fieldset, ProgressSpinner } from "primevue";

import type { DeclarationPoint } from "../types/declaration-point";
import type { PrivacyNoticeContent } from "../types/privacy-notice";

const { t, locale } = useI18n();

const props = defineProps<{
  declarationPoints: DeclarationPoint[];
  privacyNoticeHu: PrivacyNoticeContent;
  privacyNoticeEn: PrivacyNoticeContent;
  loading: boolean;
}>();

const acceptedIds = defineModel<number[]>({ required: true });
const noticeAccepted = defineModel<boolean>("noticeAccepted", {
  required: true,
});

const issuedAt = computed(() =>
  new Intl.DateTimeFormat(locale.value, {
    dateStyle: "long",
  }).format(new Date()),
);

const privacyNotice = computed(() =>
  locale.value.startsWith("hu") ? props.privacyNoticeHu : props.privacyNoticeEn,
);

const issuedAtLabel = computed(() =>
  locale.value.startsWith("hu")
    ? `Kelt: Kecskemét, ${issuedAt.value}.`
    : `Issued in Kecskemét on ${issuedAt.value}.`,
);

function pointText(point: DeclarationPoint) {
  return locale.value.startsWith("hu") ? point.textHu : point.textEn;
}
</script>

<template>
  <Card class="w-full shadow-lg">
    <template #title>
      <div
        v-if="$slots.workflow"
        class="mb-4"
      >
        <slot name="workflow" />
          <Divider />
      </div>

      <h2 class="mx-auto w-full max-w-4xl border-b border-surface-200 pb-3 text-xl font-semibold sm:text-2xl">
        {{ t("porta_declarations") }}
      </h2>
    </template>

    <template #content>
      <article class="mx-auto grid w-full max-w-4xl gap-5 rounded-xl border border-surface-300 p-2 text-sm leading-6 sm:gap-8 sm:text-base sm:leading-7 dark:border-surface-700"
>
        <h3
          class="border-b border-surface-200 pb-6 text-center text-lg font-semibold"
        >
          {{ privacyNotice.title }}
        </h3>

        <p
          v-for="introduction in privacyNotice.introductions"
          :key="introduction"
          class="text-justify"
        >
          {{ introduction }}
        </p>

        <div
          v-for="section in privacyNotice.sections"
          :key="section.title"
          class="overflow-x-auto"
        >
          <table class="mx-auto w-full min-w-[38rem] max-w-4xl border-collapse">
            <thead>
              <tr>
                <th
                  colspan="2"
                  class="border border-surface-300 !bg-surface-100 p-3 text-center font-semibold !text-surface-900 dark:border-surface-500 dark:!bg-surface-200 dark:!text-surface-900"
                >
                  {{ section.title }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in section.rows" :key="row.label">
                <th
                  class="w-1/3 border border-surface-400 p-3 text-left align-top font-medium dark:border-surface-600"
                >
                  {{ row.label }}
                </th>
                <td
                  class="border border-surface-400 p-3 text-justify align-top dark:border-surface-600"
                >
                  {{ row.value }}
                  <ul v-if="row.bullets" class="mt-2 list-inside list-square">
                    <li v-for="bullet in row.bullets" :key="bullet">
                      {{ bullet }}
                    </li>
                  </ul>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <section class="grid gap-4">
          <p>{{ privacyNotice.rightsIntro }}</p>
          <ul class="list-inside list-square space-y-2">
            <li v-for="right in privacyNotice.rights" :key="right">
              {{ right }}
            </li>
          </ul>
        </section>

        <p
          v-for="paragraph in privacyNotice.closing"
          :key="paragraph"
          class="text-justify"
        >
          {{ paragraph }}
        </p>

        <p>{{ issuedAtLabel }}</p>

        <Fieldset :legend="t(`porta_accepted_declarations`)">
          <div
            v-if="loading"
            class="flex items-center justify-center gap-3 py-6"
          >
            <ProgressSpinner class="h-8! w-8!" />
            <span>{{ t("porta_loading_declarations") }}</span>
          </div>

          <div v-else class="grid gap-4">
            <label
              for="privacy-notice-acceptance"
              class="flex cursor-pointer items-start gap-3 rounded border border-surface-300 p-4 dark:border-surface-600"
            >
              <Checkbox
                v-model="noticeAccepted"
                input-id="privacy-notice-acceptance"
                binary
              />
              <span>{{ t("porta_privacy_notice_acceptance") }}</span>
            </label>
            <label
              v-for="declarationPoint in declarationPoints"
              :key="declarationPoint.id"
              :for="`declaration-${declarationPoint.id}`"
              class="flex cursor-pointer items-start gap-3 rounded border border-surface-300 p-4 dark:border-surface-600"
            >
              <Checkbox
                v-model="acceptedIds"
                :input-id="`declaration-${declarationPoint.id}`"
                :value="declarationPoint.id"
              />
              <span>{{ pointText(declarationPoint) }}</span>
            </label>
          </div>
        </Fieldset>
      </article>
    </template>

    <template #footer>
      <div class="mx-auto w-full max-w-4xl">
        <slot name="footer" />
      </div>
    </template>
  </Card>
</template>
