<script setup lang="ts">
import { isDemo } from "../../shared/demo";
import { computed, ref } from "vue";
import { Button, Dialog } from "primevue";
import { useI18n } from "vue-i18n";
import Step from "primevue/step";
import StepList from "primevue/steplist";
import StepPanel from "primevue/steppanel";
import StepPanels from "primevue/steppanels";
import Stepper from "primevue/stepper";

import CardNumberInput from "../components/CardNumberInput.vue";
import DeclarationStep from "../components/DeclarationStep.vue";
import GuestSelectionStep from "../components/GuestSelectionStep.vue";
import PdfStep from "../components/PdfStep.vue";
import SignatureStep from "../components/SignatureStep.vue";

type PortaStep = 1 | 2 | 3 | 4;

const { t } = useI18n();
const currentStep = ref<PortaStep>(1);
const guestVisitId = ref<number | null>(null);
const guestListRefreshKey = ref(0);
const cardDialogVisible = ref(false);
const cardNumber = ref('');
const validCardNumber = computed(() => /^[0-9]{4}$/.test(cardNumber.value));

function confirmCard() {
  if (!validCardNumber.value || guestVisitId.value === null) return;
  cardDialogVisible.value = false;
  currentStep.value = 2;
}


function handleGuestSelected(selectedGuestVisitId: number) {
  guestVisitId.value = selectedGuestVisitId;
  cardNumber.value = '';
  if (isDemo) currentStep.value = 2;
  else cardDialogVisible.value = true;
}

function restartFlow() {
  cardNumber.value = '';
  cardDialogVisible.value = false;
  guestVisitId.value = null;
  currentStep.value = 1;
}

function handleSignatureCompleted() {
  guestListRefreshKey.value += 1;
  currentStep.value = 4;
}
</script>

<template>
  <main class="h-full min-h-0 p-0">
    <Dialog v-if="!isDemo" v-model:visible="cardDialogVisible" modal :header="t('porta_card_number')" class="w-full max-w-md">
      <form class="grid gap-5" @submit.prevent="confirmCard">
        <p id="card-number-help">{{ t('porta_card_number_hint') }}</p>
        <CardNumberInput otp v-if="cardDialogVisible" v-model="cardNumber" :active="cardDialogVisible" listen-globally @complete="confirmCard" aria-labelledby="card-number-help" autofocus class="w-full text-center font-mono text-2xl tracking-widest" />
        <div class="flex justify-end gap-2">
          <Button type="button" :label="t('porta_cancel_edit')" severity="secondary" outlined @click="cardDialogVisible = false" />
          <Button type="submit" :label="t('porta_card_continue')" icon="pi pi-arrow-right" :disabled="!validCardNumber" />
        </div>
      </form>
    </Dialog>
    <Stepper :value="String(currentStep)" class="h-full min-h-0">
      <StepPanels class="porta-step-panels h-full min-h-0 !bg-transparent !p-0">
        <StepPanel
          value="1"
          class="porta-step-panel h-full min-h-0 !bg-transparent !p-0"
        >
          <GuestSelectionStep
            :refresh-key="guestListRefreshKey"
            @selected="handleGuestSelected"
          >
            <template #workflow>
              <StepList>
                <Step value="1"
                  ><span class="hidden sm:inline">{{
                    t("porta_guest_selection")
                  }}</span></Step
                >
                <Step value="2" disabled
                  ><span class="hidden sm:inline">{{
                    t("porta_declarations")
                  }}</span></Step
                >
                <Step value="3" disabled
                  ><span class="hidden sm:inline">{{
                    t("porta_signature")
                  }}</span></Step
                >
                <Step value="4" disabled
                  ><span class="hidden sm:inline">PDF</span></Step
                >
              </StepList>
            </template>
          </GuestSelectionStep>
        </StepPanel>

        <StepPanel value="2" class="porta-step-panel !bg-transparent">
          <DeclarationStep
            v-if="guestVisitId !== null"
            :guest-visit-id="guestVisitId"
            :already-completed="false"
            @completed="currentStep = 3"
            @back="currentStep = 1"
            @cancel="restartFlow"
          >
            <template #workflow>
              <StepList>
                <Step value="1"
                  ><span class="hidden sm:inline">{{
                    t("porta_guest_selection")
                  }}</span></Step
                >
                <Step value="2"
                  ><span class="hidden sm:inline">{{
                    t("porta_declarations")
                  }}</span></Step
                >
                <Step value="3" disabled
                  ><span class="hidden sm:inline">{{
                    t("porta_signature")
                  }}</span></Step
                >
                <Step value="4" disabled
                  ><span class="hidden sm:inline">PDF</span></Step
                >
              </StepList>
            </template>
          </DeclarationStep>
        </StepPanel>

        <StepPanel value="3" class="porta-step-panel !bg-transparent">
          <SignatureStep
            v-if="guestVisitId !== null"
            :guest-visit-id="guestVisitId"
            :card-number="cardNumber"
            @completed="handleSignatureCompleted"
            @back="currentStep = 2"
            @cancel="restartFlow"
          >
            <template #workflow>
              <StepList>
                <Step value="1"
                  ><span class="hidden sm:inline">{{
                    t("porta_guest_selection")
                  }}</span></Step
                >
                <Step value="2"
                  ><span class="hidden sm:inline">{{
                    t("porta_declarations")
                  }}</span></Step
                >
                <Step value="3"
                  ><span class="hidden sm:inline">{{
                    t("porta_signature")
                  }}</span></Step
                >
                <Step value="4" disabled
                  ><span class="hidden sm:inline">PDF</span></Step
                >
              </StepList>
            </template>
          </SignatureStep>
        </StepPanel>

        <StepPanel value="4" class="porta-step-panel !bg-transparent">
          <PdfStep
            v-if="guestVisitId !== null && currentStep === 4"
            :guest-visit-id="guestVisitId"
            @restart="restartFlow"
          >
            <template #workflow>
              <StepList>
                <Step value="1"
                  ><span class="hidden sm:inline">{{
                    t("porta_guest_selection")
                  }}</span></Step
                >
                <Step value="2"
                  ><span class="hidden sm:inline">{{
                    t("porta_declarations")
                  }}</span></Step
                >
                <Step value="3"
                  ><span class="hidden sm:inline">{{
                    t("porta_signature")
                  }}</span></Step
                >
                <Step value="4"><span class="hidden sm:inline">PDF</span></Step>
              </StepList>
            </template>
          </PdfStep>
        </StepPanel>
      </StepPanels>
    </Stepper>
  </main>
</template>
