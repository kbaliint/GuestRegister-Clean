<script setup lang="ts">
import { ref } from "vue";
import { RouterView } from "vue-router";
import { useI18n } from "vue-i18n";
import Button from "primevue/button";
import Dialog from "primevue/dialog";
import InputText from "primevue/inputtext";
import Message from "primevue/message";
import Password from "primevue/password";

import { isAdminAuthenticated, loginToAdmin } from "../../shared/auth/test-auth";

const { t } = useI18n();
const loginName = ref("");
const loginPassword = ref("");
const loginError = ref(false);

function login() {
  loginError.value = !loginToAdmin(loginName.value, loginPassword.value);
  if (!loginError.value) loginPassword.value = "";
}
</script>

<template>
  <Dialog
    :visible="!isAdminAuthenticated"
    modal
    :closable="false"
    :close-on-escape="false"
    :header="t('admin_login_title')"
    class="w-full max-w-md"
  >
    <form class="grid gap-4" @submit.prevent="login">
      <Message v-if="loginError" severity="error">
        {{ t("admin_login_error") }}
      </Message>

      <label class="grid gap-2">
        <span>{{ t("porta_username") }}</span>
        <InputText
          v-model="loginName"
          autocomplete="username"
          autofocus
          fluid
        />
      </label>

      <label class="grid gap-2">
        <span>{{ t("porta_password") }}</span>
        <Password
          v-model="loginPassword"
          autocomplete="current-password"
          :feedback="false"
          toggle-mask
          fluid
        />
      </label>

      <Button type="submit" :label="t('porta_login')" icon="pi pi-sign-in" />
    </form>
  </Dialog>

  <main v-if="isAdminAuthenticated" class="p-4">
    <RouterView />
  </main>
</template>
