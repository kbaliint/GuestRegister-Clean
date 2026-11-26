<script setup lang="ts">
import { isDemo } from "./shared/demo";
import { computed } from "vue";
import nissinLogoUrl from "./assets/nissin-logo.svg";
import { RouterView, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import UserCard from "./shared/components/UserCard.vue";
import DarkModeToggle from "./shared/components/DarkModeToggle.vue";
import LanguageSwitch from "./shared/components/LanguageSwitch.vue";
import { Button, ConfirmDialog, DynamicDialog, Menubar, Toast } from "primevue";
import MaterialIcon from "./shared/components/MaterialIcon.vue";
import { useAuthStore } from "./stores/authstore/auth-store";

const { t, locale } = useI18n();
const route = useRoute();
const isDocumentEditor = computed(() => route.path === "/data-admin");

function applyLocale(newLocale: string) {
  locale.value = newLocale;
  localStorage.setItem("locale", newLocale);
}

const authStore = useAuthStore();

const canAccessAdmin = computed(
  () =>
    authStore.user?.roles?.some((role) =>
      ["admin", "superadmin"].includes(role.toLowerCase())
    ) ?? false
);

const canAccessPorta = computed(
  () =>
    authStore.user?.roles?.some((role) =>
      ["porta", "admin", "superadmin"].includes(role.toLowerCase())
    ) ?? false
);

interface NavigationItem {
  label: string;
  icon: string;
  isMainNavigation?: boolean;
  route?: string;
  items?: NavigationItem[];
}

function splitGuestRegistrationLabel(label: string) {
  if (label.toLocaleLowerCase().startsWith("vendég")) {
    return { accentLabel: label.slice(0, 6), suffixLabel: label.slice(6) };
  }

  if (label.toLocaleLowerCase().startsWith("guest")) {
    return { accentLabel: label.slice(0, 5), suffixLabel: label.slice(5) };
  }

  const firstSpace = label.indexOf(" ");
  return firstSpace === -1
    ? { accentLabel: label, suffixLabel: "" }
    : {
        accentLabel: label.slice(0, firstSpace),
        suffixLabel: label.slice(firstSpace),
      };
}

const guestRegistrationLabel = computed(() =>
  t("guestregister").toLocaleUpperCase(locale.value)
);
const guestRegistrationLabelParts = computed(() =>
  splitGuestRegistrationLabel(guestRegistrationLabel.value)
);

const items = computed(() => {
  const menuItems: NavigationItem[] = [];
  const isPortaOnly = canAccessPorta.value && !canAccessAdmin.value;

  if (!isPortaOnly) {
    menuItems.push({
      label: t("nav_registration"),
      icon: "productivity",
      isMainNavigation: true,
      route: "/",
    });
  }

  if (canAccessPorta.value) {
    menuItems.push({
      label: t("nav_porta"),
      icon: "door_open",
      isMainNavigation: true,
      route: "/porta",
    });
  }
    //elsodleges logikai vizsg || masodlagos vizsgalat ha 1. hamis 
  if (canAccessAdmin.value) {
    menuItems.push({
      label: t("nav_admin"),
      icon: "shield_person",
      isMainNavigation: true,
      items: [
        {
          label: t("admin_nav_overview"),
          icon: "list_alt_check",
          route: "/admin",
        },
        {
          label: t("master_data_title"),
          icon: "edit_square",
          route: "/data-admin",
        },
        ...(!isDemo ? [{ label: t("email_list_title"), icon: "mail", route: "/admin/email-list" }] : []),
      ],
    });
  }

  return menuItems;
});
</script>

<template>
  <div
    class="relative p-0 px-2 flex flex-col w-screen h-screen gap-2"
    :class="isDocumentEditor ? '!h-dvh !w-full overflow-hidden' : 'overflow-y-auto'"
  >
    <Menubar
      v-if="!isDemo || authStore.isAuthenticated"
      :model="items"
      class="sticky! top-2! z-100 flex shrink-0 min-w-0 flex-nowrap items-stretch p-2 sm:p-3"
      :pt="{
        start: { class: 'flex h-12 shrink-0 items-center' },
        button: { class: 'h-12 w-12 shrink-0' },
        buttonIcon: { class: 'text-2xl!' },
        rootList: { class: 'items-stretch' },
        end: { class: 'ml-auto flex h-12 shrink-0 items-center' },
      }"
    >
      <template #start>
        <span
          class="mr-1 flex h-12 shrink-0 items-center gap-3 select-none sm:mr-3"
        >
          <span v-if="isDemo" class="text-xs font-semibold text-primary">DEMO</span>
          <img
            v-if="!isDemo"
            :src="nissinLogoUrl"
            alt="Nissin"
            class="h-8 min-w-5 shrink-0"
          />
          <span
            class="hidden items-center text-sm font-semibold cursor-default lg:flex 2xl:text-lg"
          >
            <span class="whitespace-nowrap">
              <span class="text-primary">{{
                guestRegistrationLabelParts.accentLabel
              }}</span
              ><span>{{ guestRegistrationLabelParts.suffixLabel }}</span>
            </span>
          </span>
        </span>
      </template>
      <template #item="{ item, props, hasSubmenu }">
        <router-link
          v-if="item.route"
          v-slot="{ href, navigate }"
          :to="item.route"
          custom
        >
          <a
            v-ripple
            :href="href"
            class="flex h-12 items-center"
            v-bind="props.action"
            @click="navigate"
          >
            <MaterialIcon v-if="item.icon" :icon="item.icon" />
            <span :class="{ 'text-base 2xl:text-lg': item.isMainNavigation }">{{
              item.label
            }}</span>
          </a>
        </router-link>
        <a
          v-else
          v-ripple
          :href="item.url"
          :target="item.target"
          class="flex h-12 items-center"
          v-bind="props.action"
        >
          <MaterialIcon v-if="item.icon" :icon="item.icon" />
          <span :class="{ 'text-base 2xl:text-lg': item.isMainNavigation }">{{
            item.label
          }}</span>
          <span v-if="hasSubmenu" class="pi pi-fw pi-angle-down" />
        </a>
      </template>
      <template #end>
        <span
          class="flex h-full min-w-0 shrink-0 flex-row flex-nowrap items-stretch gap-1 sm:gap-2"
        >
          <Button
            as="a"
            v-if="!isDemo"
            href="https://intranet.nissin.hu/"
            :label="t('back_to_intranet')"
            icon="pi pi-arrow-left"
            severity="secondary"
            text
            :aria-label="t('back_to_intranet')"
            class="mr-0 h-12 w-max shrink-0 whitespace-nowrap! px-2! text-lg! font-normal! sm:mr-1 sm:px-3! xl:mr-3"
            :pt="{ label: { class: 'hidden whitespace-nowrap xl:inline' } }"
          />
          <UserCard />
          <span class="flex h-12 shrink-0 items-stretch"
            ><DarkModeToggle
          /></span>
          <span class="flex h-12 shrink-0 items-stretch">
            <LanguageSwitch @new-locale="applyLocale" />
          </span>
        </span>
      </template>
    </Menubar>
    <DynamicDialog></DynamicDialog>
    <ConfirmDialog />
    <RouterView class="relative m-2 min-h-0 min-w-0 flex-1" :class="isDocumentEditor ? '!h-auto overflow-hidden' : undefined" />
    <Toast position="bottom-right" />
  </div>
</template>
