<script setup lang="ts">
import { isDemo } from "../../shared/demo";
import { useToast } from "primevue/usetoast";
const toast = useToast();
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import Dialog from 'primevue/dialog';
import Fieldset from 'primevue/fieldset';
import ProgressSpinner from 'primevue/progressspinner';
import Tag from 'primevue/tag';
import Button from 'primevue/button';
import Message from 'primevue/message';

import { api } from '../../shared/utils/api';
import SavedPdfText from './SavedPdfText.vue';
import GuestEditDialog from '../../porta/components/GuestEditDialog.vue';
import { pdfAuthHeaders } from '../../shared/utils/pdf-api';

type RegistrationStatus = 'DRAFT' | 'COMPLETED' | 'CANCELLED';

interface GuestVisitDetails {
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
  licensePlate: string | null;
  signedAt: string | null;
  cardNumber: string | null;
  privacyNoticeAcceptedAt: string | null;
  privacyNoticeContentHu: PrivacyNoticeContent | null;
  privacyNoticeContentEn: PrivacyNoticeContent | null;
  privacyNoticeVersionAt: string | null;
  registrationStatus: RegistrationStatus;
  visitPurpose: {
    nameHu: string;
    nameEn: string;
  };
  hostDepartment: {
    nameHu: string;
    nameEn: string;
  };
}

interface PrivacyNoticeContent {
  title: string;
  introductions: string[];
  sections: Array<{
    title: string;
    rows: Array<{
      label: string;
      value: string;
      bullets?: string[];
    }>;
  }>;
  rightsIntro: string;
  rights: string[];
  closing: string[];
}

interface AcceptedDeclaration {
  id: number;
  acceptedAt: string;
  acceptedTextHu: string;
  acceptedTextEn: string;
  pointCreatedAt: string;
  pointUpdatedAt: string;
  declarationPoint: {
    id: number;
    textHu: string;
    textEn: string;
  };
}

const { t, locale } = useI18n();

const props = defineProps<{
  visible: boolean;
  guestVisitId: number | null;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  saved: [];
}>();

function handleSaved() {
  if (props.guestVisitId !== null) void loadGuestDetails(props.guestVisitId);
  emit('saved');
}

const guest = ref<GuestVisitDetails | null>(null);
const acceptedDeclarations = ref<AcceptedDeclaration[]>([]);
const loading = ref(false);
const errorMessage = ref('');
const pdfSavedAt = ref<string | null>(null);
const pdfLoading = ref(false);
const pdfDownloading = ref(false);
const pdfError = ref(false);
let detailsRequest = 0;

async function loadPdfInfo(id: number, request: number) {
  pdfLoading.value = true;
  pdfError.value = false;
  try {
    const info = await api.get(`guest-visits/${id}/pdf-info`, { headers: await pdfAuthHeaders() }).json<{ savedAt: string | null }>();
    if (request === detailsRequest) pdfSavedAt.value = info.savedAt;
  } catch {
    if (request === detailsRequest) pdfError.value = true;
  } finally {
    if (request === detailsRequest) pdfLoading.value = false;
  }
}

async function downloadSavedPdf() {
  if (!guest.value || pdfDownloading.value) return;
  const id = guest.value.id;
  const request = detailsRequest;
  pdfDownloading.value = true;
  pdfError.value = false;
  try {
    const blob = await api.get(`guest-visits/${id}/pdf`, { headers: await pdfAuthHeaders() }).blob();
    if (request !== detailsRequest) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nissin-${id}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.add({ severity: 'success', summary: t('toast_success'), detail: t('toast_download_started'), life: 4000 });
  } catch {
    if (request === detailsRequest) { pdfError.value = true; toast.add({ severity: 'error', summary: t('toast_error'), detail: t('admin_guests_pdf_error'), life: 7000 }); }
  } finally {
    pdfDownloading.value = false;
  }
}


function formatDate(value: string | null) {
  if (!value) {
    return t('admin_guests_not_provided');
  }

  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function getStatusLabel(status: RegistrationStatus) {
  const labels: Record<RegistrationStatus, string> = {
    DRAFT: t('admin_guests_status_draft'),
    COMPLETED: t('admin_guests_status_completed'),
    CANCELLED: t('admin_guests_status_cancelled'),
  };

  return labels[status];
}

function getLocalizedAcceptedDeclarationText(value: AcceptedDeclaration) {
  return locale.value.startsWith('hu')
    ? value.acceptedTextHu
    : value.acceptedTextEn;
}

function getAcceptedPrivacyNotice() {
  if (!guest.value) {
    return null;
  }

  return locale.value.startsWith('hu')
    ? guest.value.privacyNoticeContentHu
    : guest.value.privacyNoticeContentEn;
}

function getStatusSeverity(status: RegistrationStatus) {
  if (status === 'COMPLETED') {
    return 'success';
  }

  if (status === 'CANCELLED') {
    return 'danger';
  }

  return 'warn';
}

async function loadGuestDetails(id: number) {
  const request = ++detailsRequest;
  pdfSavedAt.value = null;
  void loadPdfInfo(id, request);
  loading.value = true;
  errorMessage.value = '';
  guest.value = null;
  acceptedDeclarations.value = [];

  try {
    const [guestDetails, declarations] = await Promise.all([
      api.get(`guest-visits/${id}`).json<GuestVisitDetails>(),
      api
        .get(`guest-visits/${id}/declarations`)
        .json<AcceptedDeclaration[]>(),
    ]);

    if (request !== detailsRequest) return;
    guest.value = guestDetails;
    acceptedDeclarations.value = declarations;
  } catch {
    if (request === detailsRequest) errorMessage.value = t('admin_guests_details_load_error');
  } finally {
    if (request === detailsRequest) loading.value = false;
  }
}

watch(
  () => [props.visible, props.guestVisitId] as const,
  ([visible, guestVisitId]) => {
    if (visible && guestVisitId !== null) {
      void loadGuestDetails(guestVisitId);
    } else {
      ++detailsRequest;
    }
  },
);
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    dismissable-mask
    :header="
      guest
        ? `${guest.lastName} ${guest.firstName}`
        : t('admin_guests_guest_details')
    "
    class="w-full max-w-4xl"
    @update:visible="emit('update:visible', $event)"
  >
    <div
      v-if="loading"
      class="loading"
    >
      <ProgressSpinner />
    </div>

    <p
      v-else-if="errorMessage"
      class="error"
    >
      {{ errorMessage }}
    </p>

    <div
      v-else-if="guest"
      class="grid grid-cols-1 gap-6 md:grid-cols-2"
    >
      <div class="flex items-center justify-between gap-4 md:col-span-2">
        <span>{{ t('admin_guests_registration_status') }}</span>

        <Tag
          :value="getStatusLabel(guest.registrationStatus)"
          :severity="getStatusSeverity(guest.registrationStatus)"
        />
      </div>

      <GuestEditDialog
        :visible="visible"
        :guest-visit-id="guestVisitId"
        admin
        embedded
        class="md:col-span-2"
        @saved="handleSaved"
      />
      <dl class="grid gap-4 md:col-span-2 md:grid-cols-2">
        <div v-if="!isDemo">
          <dt class="text-sm opacity-70">{{ t('porta_card_number') }}</dt>
          <dd class="font-mono text-lg font-semibold">{{ guest.cardNumber || '—' }}</dd>
        </div>
        <div>
          <dt class="text-sm opacity-70">{{ t('admin_guests_signed_at') }}</dt>
          <dd>{{ formatDate(guest.signedAt) }}</dd>
        </div>
      </dl>

      <Fieldset
        class="md:col-span-2"
        :legend="t('admin_guests_accepted_declarations')"
      >
        <div class="mb-4 grid gap-2">
          <ProgressSpinner v-if="pdfLoading" class="!h-6 !w-6" />
          <template v-else-if="pdfSavedAt">
            <Button :label="t('admin_guests_saved_pdf')" icon="pi pi-file-pdf" :loading="pdfDownloading" class="w-fit" @click="downloadSavedPdf" />
            <p class="text-sm opacity-70">{{ t('admin_guests_pdf_saved_at') }}: {{ formatDate(pdfSavedAt) }}</p>
          </template>
          <Message v-else-if="!pdfError" severity="info">{{ t('admin_guests_no_saved_pdf') }}</Message>
          <Message v-if="pdfError" severity="error">
            {{ t('admin_guests_pdf_error') }}
            <Button v-if="!pdfSavedAt" :label="t('pdf_retry')" text @click="loadPdfInfo(guest.id, detailsRequest)" />
          </Message>
        </div>
        <SavedPdfText v-if="pdfSavedAt" :key="guest.id" :guest-visit-id="guest.id" class="mb-4" />
        <Fieldset
          v-if="guest.privacyNoticeAcceptedAt"
          class="mb-4"
          :legend="t('admin_guests_privacy_notice')"
          toggleable
          collapsed
        >
          <p class="text-sm opacity-70">
            {{ t('admin_guests_declaration_accepted_at') }}:
            {{ formatDate(guest.privacyNoticeAcceptedAt) }}
          </p>
          <p
            v-if="guest.privacyNoticeVersionAt"
            class="mt-1 text-sm opacity-70"
          >
            {{ t('admin_guests_declaration_version_at') }}:
            {{ formatDate(guest.privacyNoticeVersionAt) }}
          </p>

          <div
            v-if="getAcceptedPrivacyNotice()"
            class="mt-4 grid gap-4"
          >
            <h4 class="font-semibold">
              {{ getAcceptedPrivacyNotice()?.title }}
            </h4>

            <p
              v-for="(paragraph, index) in getAcceptedPrivacyNotice()?.introductions"
              :key="`intro-${index}`"
            >
              {{ paragraph }}
            </p>

            <section
              v-for="(section, sectionIndex) in getAcceptedPrivacyNotice()?.sections"
              :key="`section-${sectionIndex}`"
              class="grid gap-2"
            >
              <h5 class="font-semibold">{{ section.title }}</h5>
              <div
                v-for="(row, rowIndex) in section.rows"
                :key="`row-${rowIndex}`"
              >
                <p><strong>{{ row.label }}:</strong> {{ row.value }}</p>
                <ul
                  v-if="row.bullets?.length"
                  class="ml-6 list-disc"
                >
                  <li
                    v-for="(bullet, bulletIndex) in row.bullets"
                    :key="`bullet-${bulletIndex}`"
                  >
                    {{ bullet }}
                  </li>
                </ul>
              </div>
            </section>

            <p>{{ getAcceptedPrivacyNotice()?.rightsIntro }}</p>
            <ol class="ml-6 list-decimal">
              <li
                v-for="(right, index) in getAcceptedPrivacyNotice()?.rights"
                :key="`right-${index}`"
              >
                {{ right }}
              </li>
            </ol>
            <p
              v-for="(paragraph, index) in getAcceptedPrivacyNotice()?.closing"
              :key="`closing-${index}`"
            >
              {{ paragraph }}
            </p>
          </div>

          <p
            v-else
            class="mt-4 opacity-70"
          >
            {{ t('admin_guests_privacy_notice_snapshot_unavailable') }}
          </p>
        </Fieldset>

        <p
          v-if="!guest.privacyNoticeAcceptedAt && acceptedDeclarations.length === 0"
          class="opacity-70"
        >
          {{ t('admin_guests_no_accepted_declarations') }}
        </p>

        <ol
          v-if="acceptedDeclarations.length > 0"
          class="grid gap-4"
        >
          <li
            v-for="(declaration, index) in acceptedDeclarations"
            :key="declaration.id"
            class="rounded-lg border border-surface-300 p-4 dark:border-surface-600"
          >
            <p class="font-medium">
              {{ index + 1 }}.
              {{ getLocalizedAcceptedDeclarationText(declaration) }}
            </p>
            <p class="mt-2 text-sm opacity-70">
              {{ t('admin_guests_declaration_accepted_at') }}:
              {{ formatDate(declaration.acceptedAt) }}
            </p>
            <p class="mt-1 text-sm opacity-70">
              {{ t('admin_guests_declaration_point_created_at') }}:
              {{ formatDate(declaration.pointCreatedAt) }}
            </p>
            <p class="mt-1 text-sm opacity-70">
              {{ t('admin_guests_declaration_version_at') }}:
              {{ formatDate(declaration.pointUpdatedAt) }}
            </p>
          </li>
        </ol>
      </Fieldset>
    </div>
  </Dialog>
</template>
