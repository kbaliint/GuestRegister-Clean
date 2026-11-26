<script setup lang="ts">
import { isDemo } from "../demo";
//import { useAuthStore } from '@/stores/auth-store/auth-store'
import { useI18n } from "vue-i18n";
import DarkModeToggle from "./DarkModeToggle.vue";
import LanguageSwitch from "./LanguageSwitch.vue";
import { Button } from "primevue";
import { computed, inject, ref } from "vue";
import { useRoute } from "vue-router";
import MaterialIcon from "./MaterialIcon.vue";
import { logoutFromAdmin } from "../auth/test-auth";
import { useAuthStore } from "../../stores/authstore/auth-store";

const route = useRoute();
const dialogRef = inject<any>("dialogRef");
const accountUrl = `${import.meta.env.VITE_AUTH_URL}/realms/${
  import.meta.env.VITE_AUTH_REALM
}/account`;
const { t, locale } = useI18n();
const authStore = useAuthStore();
const usedLocale = ref<string>();
const changedLocale = computed(() => {
  return localStorage.getItem("locale") !== usedLocale.value;
});
function applyLocale() {
  locale.value = usedLocale.value as string;
  localStorage.setItem("locale", usedLocale.value as string);
}
function logout() {
  if (route.path.startsWith("/admin")) {
    logoutFromAdmin();
  } else if (route.path.startsWith("/porta")) {
    void authStore.logout();
  }

  dialogRef?.value?.close();
}
</script>

<template>
  <div class="w-full h-full flex flex-col gap-1 items-start justify-start">
    <span class="capitalize whitespace-nowrap">{{ t("app_options") }}</span>
    <span
      class="flex w-full h-fit justify-between items-center border-t-1 border-[var(--p-content-border-color)] p-2"
    >
      <a class="capitalize whitespace-nowrap">{{ t("theme") }} </a>
      <DarkModeToggle />
    </span>
    <span
      class="flex flex-row w-full h-fit justify-between items-center border-t-1 border-[var(--p-content-border-color)] p-2 gap-2"
    >
      <a class="capitalize whitespace-nowrap grow">{{ t("language") }}</a>
      <span class="w-fit flex justify-center items-center h-full gap-2">
        <LanguageSwitch @new-locale="(newLocale) => (usedLocale = newLocale)" />

        <Button
          :disabled="!changedLocale"
          @click="applyLocale"
          class="overflow-hidden shrink-0"
        >
          <MaterialIcon icon="save" /><a>{{ t("apply_language") }}</a>
        </Button>
      </span>
    </span>
    <span
      class="flex w-full h-fit justify-between items-center border-t-1 border-[var(--p-content-border-color)] p-2 gap-2"
    >
      <a class="capitalize whitespace-nowrap">{{ t("user_info") }}</a
      ><span v-if="isDemo">{{ authStore.user?.username }} (DEMO)</span><a v-else :href="accountUrl" target="_blank"
        ><Button> <MaterialIcon icon="jump_to_element" /> </Button
      ></a>
    </span>
    <span
      v-if="!isDemo && (route.path.startsWith('/admin') || route.path.startsWith('/porta'))"
      class="flex w-full h-fit justify-between items-center border-t-1 border-[var(--p-content-border-color)] p-2 gap-2"
    >
      <a class="capitalize whitespace-nowrap"></a>
      <Button
        :label="t('logout')"
        icon="pi pi-sign-out"
        severity="danger"
        @click="logout"
      />
    </span>
  </div>
</template>
