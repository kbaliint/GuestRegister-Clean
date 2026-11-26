<script setup lang="ts">
import { useToast } from "primevue/usetoast";
const toast = useToast();
import Divider from "primevue/divider";
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { jsPDF } from "jspdf";
import Button from "primevue/button";
import Card from "primevue/card";
import Message from "primevue/message";
import ProgressSpinner from "primevue/progressspinner";
import dejavuSansUrl from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url";
import dejavuSansBoldUrl from "dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url";

import { api } from "../../shared/utils/api";
import { pdfAuthHeaders, savePdf } from "../../shared/utils/pdf-api";

import type { PdfData } from "../types/pdf-data";

const sectionLabels: Record<string, string> = {
  GENERAL: "ÁLTALÁNOS ELŐÍRÁSOK / GENERAL RULES",
  VISITOR_DECLARATION: "LÁTOGATÓI NYILATKOZAT / VISITOR DECLARATION",
  GENERAL_SAFETY: "ÁLTALÁNOS BIZTONSÁGI ELŐÍRÁSOK / GENERAL SAFETY RULES",
  CLOTHING_HYGIENE:
    "RUHÁZATI ÉS HIGIÉNIAI ELŐÍRÁSOK / CLOTHING AND HYGIENE RULES",
  HEALTH_DECLARATION: "EGÉSZSÉGÜGYI NYILATKOZAT / HEALTH DECLARATION",
  NDA: "TITOKTARTÁSI SZERZŐDÉS / NON-DISCLOSURE AGREEMENT",
};

const sectionOrder = [
  "GENERAL",
  "VISITOR_DECLARATION",
  "GENERAL_SAFETY",
  "CLOTHING_HYGIENE",
  "HEALTH_DECLARATION",
  "NDA",
];

const props = defineProps<{
  guestVisitId: number;
  previewData?: PdfData;
}>();

const emit = defineEmits<{
  restart: [];
}>();

const { t } = useI18n();
const pdfData = ref<PdfData | null>(null);
const pdfBlob = ref<Blob | null>(null);
const previewUrl = ref("");
const isLoading = ref(true);
const loadError = ref(false);
let disposed = false;
let fontFilesPromise: Promise<[string, string]> | null = null;
let nissinLogoPromise: Promise<string> | null = null;

const nissinLogoSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 514 257">
    <path fill="#f00000" d="M.205.089C.205 141.912 115.192 256.911 257.02 256.911c141.817 0 256.775-114.999 256.775-256.822H.205z"/>
    <path fill="#fff" d="M228.016 95.905c4.339 1.274 8.73 5.265 8.816 9.985.111 7.108-6.051 10.39-11.918 10.39l-1.226.115h-32.654v23.772h32.654l6.56-.037c18.331 0 33.189-14.549 33.189-32.515 0-11.333-4.286-20.994-13.277-26.816l-2.204-1.995c-6.625-3.966-10.677-5.384-10.677-5.384l-8.002-3.454c-7.515-2.549-10.641-4.65-10.641-10.387 0-5.769 4.77-10.431 10.641-10.431l1.213-.131h26.521V25.278h-26.521l-6.544.021c-18.354 0-33.207 14.578-33.207 32.502 0 11.321 5.896 21.322 14.869 27.136 0 0 11.627 6.522 14.204 7.154l7.806 3.511.398.303z"/>
    <path fill="#fff" d="M293.974 119.697c4.355 1.295 8.743 5.277 8.858 9.964.114 7.129-6.076 10.387-11.932 10.387l-1.204.119H257.01v23.714h32.686l6.539-.024c18.347 0 33.199-14.524 33.199-32.475 0-11.292-4.277-20.949-13.279-26.758l-2.204-2c-6.67-3.982-10.677-5.396-10.677-5.396l-8.026-3.425c-7.515-2.577-10.633-4.663-10.633-10.402 0-5.765 4.782-10.407 10.633-10.407l1.204-.123h26.537V49.165h-33.063c-18.343 0-33.186 14.553-33.186 32.466 0 11.316 5.894 21.302 14.867 27.111 0 0 11.615 6.522 14.18 7.153l7.793 3.516.394.286z"/>
    <rect fill="#fff" width="24.78" height="91.06" x="336.568" y="49.107"/>
    <rect fill="#fff" width="24.739" height="91.047" x="156.085" y="49.12"/>
    <path fill="#fff" d="M65.022 49.149v91.034h24.062v-48.31l16.627 26.861c3.572 5.949 9.382 13.394 16.736 17.659 4.45 2.561 11.165 5.002 19.286 5.002V49.149h-24.058v46.314L89.478 49.149H65.022z"/>
    <path fill="#fff" d="M375.778 49.149v91.034h24.083v-48.31l16.602 26.861c3.618 5.949 9.407 13.394 16.737 17.659 4.482 2.561 11.177 5.002 19.326 5.002V49.149h-24.071v46.314l-28.238-46.314h-24.439z"/>
  </svg>`;

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }

  return btoa(binary);
}

function loadFontFiles() {
  fontFilesPromise ??= Promise.all(
    [dejavuSansUrl, dejavuSansBoldUrl].map(async (fontUrl) => {
      const response = await fetch(fontUrl);

      if (!response.ok) {
        throw new Error("A PDF betűkészlete nem tölthető be.");
      }

      return arrayBufferToBase64(await response.arrayBuffer());
    }),
  ) as Promise<[string, string]>;

  return fontFilesPromise;
}

function loadNissinLogo() {
  nissinLogoPromise ??= new Promise<string>((resolve, reject) => {
    const image = new Image();
    const source = URL.createObjectURL(
      new Blob([nissinLogoSvg], { type: "image/svg+xml;charset=utf-8" }),
    );

    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 514;
      canvas.height = 257;
      const context = canvas.getContext("2d");

      if (!context) {
        URL.revokeObjectURL(source);
        reject(new Error("A Nissin logó nem rajzolható meg."));
        return;
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(source);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => {
      URL.revokeObjectURL(source);
      reject(new Error("A Nissin logó nem tölthető be."));
    };
    image.src = source;
  });

  return nissinLogoPromise;
}

async function loadPdfData() {
  isLoading.value = true;
  loadError.value = false;

  try {
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = "";
    pdfBlob.value = null;
    const data = props.previewData ?? await api
      .get("guest-visits/" + props.guestVisitId + "/pdf-data", { headers: await pdfAuthHeaders() })
      .json<PdfData>();
    pdfData.value = data;

    const document = await createPdfDocument(data);
    pdfBlob.value = props.previewData ? document.output("blob") : await savePdf(props.guestVisitId, document.output("blob"));
    if (!disposed) previewUrl.value = URL.createObjectURL(pdfBlob.value);
  } catch {
    fontFilesPromise = null;
    nissinLogoPromise = null;
    loadError.value = true;
    if (!disposed) toast.add({ severity: 'error', summary: t('toast_error'), detail: t('porta_pdf_archive_error'), life: 7000 });
  } finally {
    isLoading.value = false;
  }
}

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("hu-HU", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

async function createPdfDocument(data: PdfData) {
  const [regularFont, boldFont] = await loadFontFiles();
  const nissinLogo = await loadNissinLogo();
  const document = new jsPDF({
    unit: "mm",
    format: "a4",
    putOnlyUsedFonts: true,
  });
  document.addFileToVFS("DejaVuSans.ttf", regularFont);
  document.addFont("DejaVuSans.ttf", "DejaVuSans", "normal");
  document.addFileToVFS("DejaVuSans-Bold.ttf", boldFont);
  document.addFont("DejaVuSans-Bold.ttf", "DejaVuSans", "bold");
  const margin = 18;
  const contentWidth = document.internal.pageSize.getWidth() - margin * 2;
  const pageBottom = document.internal.pageSize.getHeight() - margin;
  let y = 20;

  const ensureSpace = (height: number) => {
    if (y + height <= pageBottom) return;
    document.addPage();
    y = 20;
  };

  const addText = (text: string, fontSize = 10, gap = 4) => {
    document.setFontSize(fontSize);
    const lines = document.splitTextToSize(text, contentWidth) as string[];
    const height = lines.length * fontSize * 0.42;
    ensureSpace(height);
    document.text(lines, margin, y);
    y += height + gap;
  };

  const resolvePointText = (text: string) =>
    text
      .replaceAll("{{companyName}}", data.companyName)
      .replaceAll(
        "{{representativeName}}",
        `${data.lastName} ${data.firstName}`,
      );

  const pageWidth = document.internal.pageSize.getWidth();
  const headerRight = pageWidth - margin;
  const headerInformationLeft = 82;
  const logoWidth = 15;
  const logoHeight = 7.5;

  document.addImage(nissinLogo, "PNG", margin + 10, 15, logoWidth, logoHeight);
  document.setFont("DejaVuSans", "normal");
  document.setFontSize(8);
  document.text("NISSIN Foods Kft.", headerRight, 20, { align: "right" });

  document.setDrawColor(210, 210, 210);
  document.setLineWidth(0.2);
  document.line(headerInformationLeft, 28, headerRight, 28);

  const qaLabel = "QA Department:";
  document.setFont("DejaVuSans", "bold");
  document.text(qaLabel, headerInformationLeft, 37);
  const qaLabelWidth = document.getTextWidth(qaLabel);
  document.setFont("DejaVuSans", "normal");
  document.text(
    " 6000 Kecskemét Momofuku u.4. HUNGARY",
    headerInformationLeft + qaLabelWidth,
    37,
  );
  document.text(
    "Tel:(+36-76) 503-281 Fax: (+36-76) 503-280 QA.HU@nissin.com",
    headerRight,
    44,
    { align: "right" },
  );
  document.line(headerInformationLeft, 51, headerRight, 51);
  y = 61;

  if (data.includeExternalWorkerDirections) {
    document.setFont("DejaVuSans", "bold");
    addText(
      "RENDELKEZÉS KÜLSŐ MUNKAVÁLLALÓK TERMELŐ ÜZEMBEN TÖRTÉNŐ MUNKAVÉGZÉSÉRŐL /",
      12,
      2,
    );
    addText(
      "DIRECTIONS FOR OUTSIDE PARTNERS WORK IN THE PRODUCTION AREA",
      11,
      6,
    );

    document.setFont("DejaVuSans", "normal");
    addText(
      `Munkavállaló neve / Supplier's name: ${data.lastName} ${data.firstName}`,
    );
    addText(
      `Munkavégzés célja / Aim of work to NISSIN: ${data.visitPurpose.nameHu} / ${data.visitPurpose.nameEn}`,
    );
    addText(
      `Mely cégtől érkezett? / Which company do you come from?: ${data.companyName}`,
    );
    addText(
      `Fogadó osztály / Host department: ${data.hostDepartment.nameHu} / ${data.hostDepartment.nameEn}`,
    );
    addText(
      `Munkavégzés időtartama / Period of work: ${formatDate(
        data.arrivalAt,
      )} – ${formatDate(data.departureAt)}`,
      10,
      8,
    );
  }

  let previousSection = "";
  let pointIndexInSection = 0;
  const orderedPdfPoints = [...data.pdfPoints].sort((first, second) => {
    const firstSection = sectionOrder.indexOf(
      first.usage === "NDA" ? "NDA" : first.section,
    );
    const secondSection = sectionOrder.indexOf(
      second.usage === "NDA" ? "NDA" : second.section,
    );
    const sectionDifference =
      (firstSection === -1 ? sectionOrder.length : firstSection) -
      (secondSection === -1 ? sectionOrder.length : secondSection);

    return sectionDifference || first.sortOrder - second.sortOrder;
  });

  for (const point of orderedPdfPoints) {
    const displaySection = point.usage === "NDA" ? "NDA" : point.section;

    if (displaySection !== previousSection) {
      pointIndexInSection = 0;
      ensureSpace(14);
      document.setFont("DejaVuSans", "bold");
      if (!point.isExternalWorkerDirection && displaySection !== "NDA") {
        addText(sectionLabels[displaySection] ?? displaySection, 11, 4);
      }
      document.setFont("DejaVuSans", "normal");
      previousSection = displaySection;
    }

    if (point.usage === "NDA") {
      addText(resolvePointText(point.textHu), 9, 2);
      addText(resolvePointText(point.textEn), 9, 5);
    } else if (
      point.section === "VISITOR_DECLARATION" &&
      pointIndexInSection === 0
    ) {
      document.setFont("DejaVuSans", "bold");
      addText(resolvePointText(point.textHu), 9, 2);
      document.setFont("DejaVuSans", "normal");
      addText(resolvePointText(point.textEn), 9, 5);
    } else {
      addText(
        `• ${resolvePointText(point.textHu)}\n${resolvePointText(point.textEn)}`,
        9,
        5,
      );
    }
    pointIndexInSection += 1;
  }

  ensureSpace(52);
  document.setFont("DejaVuSans", "bold");
  addText("PARTNER ALÁÍRÁSA / CONTRACTOR SIGNATURE", 10, 3);
  document.setFont("DejaVuSans", "normal");

  const signatureProperties = document.getImageProperties(data.signature);
  const maximumSignatureWidth = 70;
  const maximumSignatureHeight = 28;
  const signatureScale = Math.min(
    maximumSignatureWidth / signatureProperties.width,
    maximumSignatureHeight / signatureProperties.height,
  );
  const signatureWidth = signatureProperties.width * signatureScale;
  const signatureHeight = signatureProperties.height * signatureScale;

  document.addImage(
    data.signature,
    "PNG",
    margin,
    y,
    signatureWidth,
    signatureHeight,
  );
  y += signatureHeight + 2;
  document.setDrawColor(120);
  document.line(margin, y, margin + maximumSignatureWidth, y);
  y += 5;
  addText(
    data.lastName +
      " " +
      data.firstName +
      " – Aláírva / Signed: " +
      formatDate(data.signedAt),
    9,
    0,
  );

  if (props.previewData) {
    const pages = document.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
      document.setPage(page);
      document.setFont("DejaVuSans", "bold");
      document.setFontSize(9);
      document.setTextColor(180, 40, 40);
      document.text("ELŐNÉZET / PREVIEW", margin, 10);
    }
  }
  return document;
}

function getPdfFileName(data: PdfData) {
  return (
    "nissin-" +
    data.lastName +
    "-" +
    data.firstName +
    "-" +
    data.id +
    ".pdf"
  )
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9.-]+/g, "-")
    .toLowerCase();
}

function downloadPdf() {
  if (!pdfData.value || !pdfBlob.value) return;

  const downloadUrl = URL.createObjectURL(pdfBlob.value);
  const link = window.document.createElement("a");
  link.href = downloadUrl;
  link.download = (props.previewData ? "preview-" : "") + getPdfFileName(pdfData.value);
  link.click();
  URL.revokeObjectURL(downloadUrl);
}

onMounted(loadPdfData);
onBeforeUnmount(() => {
  disposed = true;
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
});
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

      <h2 class="mx-auto w-full max-w-4xl text-xl font-semibold sm:text-2xl">
        {{ t("porta_pdf_title") }}
      </h2>
    </template>

    <template #content>
      <div class="mx-auto w-full max-w-4xl">
        <div v-if="isLoading" class="flex justify-center py-8">
          <ProgressSpinner />
        </div>

        <Message v-else-if="loadError" severity="error">
          {{ t("porta_pdf_archive_error") }}
          <Button :label="t('pdf_retry')" text @click="loadPdfData" />
        </Message>

        <template v-else>
          <Message v-if="!previewData" severity="success">
            {{ t("porta_entry_completed") }}
          </Message>

          <iframe
            v-if="previewUrl"
            :src="previewUrl"
            :title="t('porta_pdf_preview')"
            class="mt-4 h-[60vh] min-h-96 sm:h-[70vh] sm:min-h-[32rem] w-full rounded-lg border border-surface-300 dark:border-surface-700"
          />
        </template>
      </div>
    </template>

    <template #footer>
      <div
        class="mx-auto flex w-full max-w-4xl flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end"
      >
        <Button
          :label="t('porta_download_pdf')"
          icon="pi pi-download"
          severity="danger"
          :disabled="!pdfBlob"
          class="w-full sm:w-auto"
          @click="downloadPdf"
        />
        <Button
          v-if="!previewData"
          :label="t('porta_new_entry')"
          icon="pi pi-plus"
          severity="secondary"
          class="w-full sm:w-auto"
          :disabled="isLoading || loadError || !pdfBlob"
          @click="emit('restart')"
        />
      </div>
    </template>
  </Card>
</template>
