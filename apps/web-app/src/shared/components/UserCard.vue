<script setup lang="ts">
import { isDemo } from '../demo'
import { computed, ref } from 'vue'
import { Button, Menu } from 'primevue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '../../stores/authstore/auth-store.ts'

const { t } = useI18n()
const authStore = useAuthStore()
const firstName = computed(() => authStore.user?.firstName?.trim() ?? '')

const userMenu = ref<InstanceType<typeof Menu> | null>(null)

const userMenuItems = computed(() => [
  ...(isDemo ? [{ label: authStore.user?.username + ' (DEMO)', disabled: true }] : []),
  {
    label: t('logout'),
    icon: 'pi pi-sign-out',
    command: () => authStore.logout(),
  },
])
</script>

<template>
  <div class="flex h-12 shrink-0 items-center">
    <Button
      :label="t('welcome_message', { user: firstName })"
      icon="pi pi-user"
      class="h-12"
      aria-haspopup="true"
      aria-controls="user-menu"
      :pt="{ label: { class: 'hidden xl:inline' } }"
      @click="userMenu?.toggle($event)"
    >
      <template #default>
        <i class="pi pi-user" aria-hidden="true" />
        <span class="hidden whitespace-nowrap xl:inline">
          {{ t('welcome_message', { user: firstName }) }}
        </span>
        <i class="pi pi-chevron-down" aria-hidden="true" />
      </template>
    </Button>

    <Menu
      id="user-menu"
      ref="userMenu"
      :model="userMenuItems"
      popup
    />
  </div>
</template>