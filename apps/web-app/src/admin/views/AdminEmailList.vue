<script setup lang="ts">
import { useToast } from "primevue/usetoast";
const toast = useToast();
import { onMounted, ref } from "vue";
import { Button, Card, InputText, Message } from "primevue";
import { useI18n } from "vue-i18n";
import { HTTPError } from "ky";
import { api } from "../../shared/utils/api";
import { pdfAuthHeaders } from "../../shared/utils/pdf-api";

const { t } = useI18n();
const emails = ref<string[]>([]);
const email = ref("");
const editing = ref<string | null>(null);
const loading = ref(true);
const loaded = ref(false);
const saving = ref(false);
const error = ref("");

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const result = await api.get("email-list", { headers: await pdfAuthHeaders() }).json<{ emails: string[] }>();
    emails.value = result.emails;
    loaded.value = true;
  } catch { error.value = t("email_list_load_error"); toast.add({ severity: 'error', summary: t('toast_error'), detail: t('email_list_load_error'), life: 7000 }); }
  finally { loading.value = false; }
}
function cancelEdit() { editing.value = null; email.value = ""; }
function edit(value: string) { editing.value = value; email.value = value; error.value = ""; }
async function change(method: "post" | "patch" | "delete", value: string) {
  if (saving.value || !loaded.value) return;
  saving.value = true;
  error.value = "";
  try {
    const result = await api[method]("email-list", {
      headers: await pdfAuthHeaders(),
      json: { email: value.trim(), ...(method === "patch" ? { previousEmail: editing.value } : {}) },
    }).json<{ emails: string[] }>();
    emails.value = result.emails;
    if (method !== "delete" || editing.value === value) cancelEdit();
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t(method === 'delete' ? 'toast_email_deleted' : method === 'post' ? 'toast_email_added' : 'toast_email_updated'), life: 4000 });
  } catch (failure) {
    let message = "";
    if (failure instanceof HTTPError) {
      const body = (failure.data ?? {}) as { message?: string | string[] };
      message = typeof body.message === "string" ? body.message : "";
      if (failure.response.status === 400 && message !== "EMAIL_LIST_FULL") message = "EMAIL_INVALID";
    }
    error.value = t(({ EMAIL_ALREADY_EXISTS: "email_list_duplicate", EMAIL_NOT_FOUND: "email_list_missing", EMAIL_LIST_FULL: "email_list_full", EMAIL_INVALID: "email_list_invalid" } as Record<string, string>)[message] ?? "email_list_save_error");
    toast.add({ severity: 'error', summary: t('toast_error'), detail: error.value, life: 7000 });
  } finally { saving.value = false; }
}
onMounted(load);
</script>

<template>
  <main class="mx-auto w-full max-w-3xl p-4">
    <Card>
      <template #title>{{ t("email_list_title") }}</template>
      <template #content>
        <div class="grid gap-5" :aria-busy="loading || saving">
          <p class="text-muted-color">{{ t("email_list_description") }}</p>
          <Message v-if="error" severity="error" aria-live="polite">{{ error }}</Message>
          <p v-if="loading">{{ t("email_list_loading") }}</p>
          <Button v-else-if="!loaded" :label="t('email_list_retry')" @click="load" />
          <template v-else>
            <form class="flex flex-wrap items-end gap-3" @submit.prevent="change(editing ? 'patch' : 'post', email)">
              <label for="recipient-email" class="grid min-w-0 flex-1 gap-2">
                {{ t("email_list_address") }}
                <InputText id="recipient-email" v-model="email" type="email" required maxlength="254" autocomplete="off" :disabled="saving" fluid />
              </label>
              <Button type="submit" :label="t(editing ? 'email_list_save' : 'email_list_add')" :icon="editing ? 'pi pi-check' : 'pi pi-plus'" :loading="saving" :disabled="!email.trim()" />
              <Button v-if="editing" type="button" :label="t('email_list_cancel')" severity="secondary" :disabled="saving" @click="cancelEdit" />
            </form>
            <ul v-if="emails.length" class="flex flex-wrap gap-2" :aria-label="t('email_list_title')">
              <li v-for="address in emails" :key="address" class="recipient-chip flex min-w-0 max-w-full items-center">
                <button type="button" class="min-w-0 cursor-pointer break-all rounded text-left font-semibold focus-visible:outline-2" :disabled="saving" :aria-label="t('email_list_edit_label', { email: address })" @click="edit(address)">{{ address }}</button>
                <Button class="recipient-remove" icon="pi pi-times" text rounded size="small" severity="secondary" :disabled="saving" :aria-label="t('email_list_delete_label', { email: address })" @click="change('delete', address)" />
              </li>
            </ul>
            <p v-else class="text-muted-color">{{ t("email_list_empty") }}</p>
          </template>
        </div>
      </template>
    </Card>
  </main>
</template>

<style scoped>
.recipient-chip {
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
.recipient-remove {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  padding: 0;
  color: var(--p-primary-color, #a52b2f);
}
</style>
