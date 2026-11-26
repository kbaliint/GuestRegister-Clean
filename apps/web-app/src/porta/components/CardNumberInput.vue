<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import InputOtp from "primevue/inputotp";
import InputText from "primevue/inputtext";

const props = withDefaults(defineProps<{
  otp?: boolean;
  active?: boolean;
  listenGlobally?: boolean;
  disabled?: boolean;
}>(), { otp: false, active: true, listenGlobally: false, disabled: false });
const model = defineModel<string>({ required: true });
const emit = defineEmits<{ complete: [] }>();
const otpRoot = ref<HTMLElement | null>(null);
let mounted = false;
let listening = false;

function onInput(event: Event) {
  const input = event.target as HTMLInputElement;
  const value = input.value.replace(/[^0-9]/g, '').slice(-4);
  input.value = value;
  model.value = value;
}

function appendDigits(value: string) {
  model.value = (model.value + value.replace(/[^0-9]/g, '')).slice(-4);
  syncOtp();
}
function syncOtp() {
  void nextTick(() => {
    const inputs = otpRoot.value?.querySelectorAll('input');
    inputs?.forEach((input, index) => { input.value = model.value[index] ?? ''; });
    inputs?.[Math.min(model.value.length, 3)]?.focus();
  });
}
function onOtpInput(event: Event) {
  if (props.disabled || !props.active) return;
  event.stopImmediatePropagation();
  appendDigits((event.target as HTMLInputElement).value);
}
function onOtpPaste(event: ClipboardEvent) {
  if (props.disabled || !props.active) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  appendDigits(event.clipboardData?.getData('text') ?? '');
}
function onKeydown(event: KeyboardEvent) {
  if (!props.active || props.disabled || event.defaultPrevented || event.isComposing ||
      event.ctrlKey || event.altKey || event.metaKey) return;
  const target = event.target;
  const ownOtp = props.otp && target instanceof Node && otpRoot.value?.contains(target);
  if (!props.listenGlobally && !ownOtp) return;
  // Inputs (including this one) use native input events; never duplicate digits.
  if (!ownOtp && target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return;
  if (/^[0-9]$/.test(event.key)) {
    event.preventDefault();
    event.stopImmediatePropagation();
    appendDigits(event.key);
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    event.stopImmediatePropagation();
    model.value = model.value.slice(0, -1);
    if (ownOtp) syncOtp();
  } else if (event.key === 'Enter' && /^[0-9]{4}$/.test(model.value)) {
    event.preventDefault();
    event.stopImmediatePropagation();
    emit('complete');
  }
}

function updateListener() {
  const shouldListen = mounted && props.active && (props.listenGlobally || props.otp) && !props.disabled;
  if (shouldListen && !listening) {
    window.addEventListener('keydown', onKeydown, true);
    listening = true;
  } else if (!shouldListen && listening) {
    window.removeEventListener('keydown', onKeydown, true);
    listening = false;
  }
}
onMounted(() => { mounted = true; updateListener(); });
watch(() => [props.active, props.listenGlobally, props.disabled, props.otp], updateListener);
onUnmounted(() => { mounted = false; updateListener(); });
</script>

<template>
  <div v-if="otp" ref="otpRoot" @input.capture="onOtpInput" @paste.capture="onOtpPaste">
    <InputOtp :model-value="model" :length="4" integer-only :disabled="disabled" class="justify-center" />
  </div>
  <InputText v-else
    :model-value="model"
    :disabled="disabled"
    inputmode="numeric"
    autocomplete="off"
    pattern="[0-9]{4}"
    @input="onInput"
  />
</template>
