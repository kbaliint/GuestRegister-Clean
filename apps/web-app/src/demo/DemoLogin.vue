<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Button, Message } from 'primevue';
import { useAuthStore } from '../stores/authstore/auth-store';
import DarkModeToggle from '../shared/components/DarkModeToggle.vue';
import LanguageSwitch from '../shared/components/LanguageSwitch.vue';
const auth = useAuthStore();
const router = useRouter();
const { t, locale } = useI18n();
const busy = ref<'porta' | 'admin' | null>(null);
const failed = ref(false);
async function login(role: 'porta' | 'admin') {
  if (busy.value) return;
  busy.value = role; failed.value = false;
  try { await auth.loginDemo(role); await router.replace(role === 'porta' ? '/porta' : '/'); }
  catch { failed.value = true; }
  finally { busy.value = null; }
}
function language(value: string) { locale.value = value; localStorage.setItem('locale', value); }
</script>
<template>
  <main class="flex min-h-full items-center justify-center p-4 sm:p-8">
    <section class="w-full max-w-3xl rounded-2xl border border-surface-200 bg-surface-0 p-6 shadow-lg dark:border-surface-700 dark:bg-surface-900 sm:p-10">
      <div class="mb-8 flex flex-wrap items-center justify-between gap-4">
        <span class="text-sm font-semibold text-primary">GuestRegister · DEMO</span>
        <div class="flex items-center gap-3"><DarkModeToggle /><LanguageSwitch @new-locale="language" /></div>
      </div>
      <h1 class="text-3xl font-semibold">{{ t('demo_login_title') }}</h1>
      <p class="mt-3 text-muted-color">{{ t('demo_login_description') }}</p>
      <Message v-if="failed" severity="error" class="mt-5">{{ t('demo_login_error') }}</Message>
      <div class="mt-8 grid gap-5 sm:grid-cols-2">
        <div v-for="role in (['porta', 'admin'] as const)" :key="role" class="flex flex-col gap-4 rounded-xl border border-surface-200 p-6 dark:border-surface-700">
          <i :class="role === 'porta' ? 'pi pi-id-card' : 'pi pi-shield'" class="text-3xl text-primary" aria-hidden="true" />
          <h2 class="text-xl font-semibold">{{ t('demo_role_' + role) }}</h2>
          <p class="flex-1 text-muted-color">{{ t('demo_role_' + role + '_description') }}</p>
          <span class="text-sm text-muted-color">demo.{{ role }}</span>
          <Button :label="t('demo_login_as', { role: t('demo_role_' + role) })" :loading="busy === role" :disabled="busy !== null" @click="login(role)" />
        </div>
      </div>
    </section>
  </main>
</template>
