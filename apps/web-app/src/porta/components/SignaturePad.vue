<script setup lang="ts">
import { onMounted, ref } from "vue";
import Button from "primevue/button";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const canvas = ref<HTMLCanvasElement | null>(null);
const isDrawing = ref(false);
const hasDrawing = ref(false);

function getContext() {
  return canvas.value?.getContext("2d") ?? null;
}

function getPosition(event: PointerEvent) {
  const element = canvas.value;

  if (!element) {
    return null;
  }

  const rectangle = element.getBoundingClientRect();

  return {
    x: ((event.clientX - rectangle.left) * element.width) / rectangle.width,
    y: ((event.clientY - rectangle.top) * element.height) / rectangle.height,
  };
}

function startDrawing(event: PointerEvent) {
  const context = getContext();
  const position = getPosition(event);

  if (!context || !position) {
    return;
  }

  isDrawing.value = true;
  canvas.value?.setPointerCapture(event.pointerId);

  context.beginPath();
  context.moveTo(position.x, position.y);
  context.lineTo(position.x + 0.01, position.y + 0.01);
  context.stroke();
  hasDrawing.value = true;
}

function draw(event: PointerEvent) {
  if (!isDrawing.value) {
    return;
  }

  const context = getContext();
  const position = getPosition(event);

  if (!context || !position) {
    return;
  }

  context.lineTo(position.x, position.y);
  context.stroke();
  hasDrawing.value = true;
}

function stopDrawing() {
  isDrawing.value = false;
  getContext()?.closePath();
}

function clearSignature() {
  const element = canvas.value;
  const context = getContext();

  if (!element || !context) {
    return;
  }

  context.clearRect(0, 0, element.width, element.height);
  hasDrawing.value = false;
}

function getSignature(): string | null {
  if (!canvas.value || !hasDrawing.value) {
    return null;
  }

  return canvas.value.toDataURL("image/png");
}

defineExpose({
  clearSignature,
  getSignature,
});

onMounted(() => {
  const context = getContext();

  if (!context) {
    return;
  }

  context.lineWidth = 2;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "#111827";
});
</script>

<template>
  <section class="flex flex-col gap-3">
    <p class="font-medium">{{ t("porta_sign_instruction") }}</p>

    <canvas
      ref="canvas"
      width="900"
      height="300"
      class="h-64 w-full touch-none rounded-lg border-2 border-surface-300 bg-white shadow-inner sm:h-72"
      @pointerdown="startDrawing"
      @pointermove="draw"
      @pointerup="stopDrawing"
      @pointercancel="stopDrawing"
    />

    <div class="flex justify-end">
      <Button
        :label="t('porta_clear_signature')"
        icon="pi pi-eraser"
        severity="secondary"
        type="button"
        :disabled="!hasDrawing"
        @click="clearSignature"
      />
    </div>
  </section>
</template>
