<script setup lang="ts">
import { Button, SelectButton } from 'primevue'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import MaterialIcon from './MaterialIcon.vue'
import NationalFlag from './NationalFlag.vue'
 
const { locale, availableLocales } = useI18n()
const usedLocale = ref<string>(locale.value)
const emit = defineEmits(['newLocale'])
const nextLocale = computed(() => availableLocales.find(value => value !== usedLocale.value) ?? usedLocale.value)
const nextLanguageLabel = computed(() => nextLocale.value.startsWith('hu') ? 'Váltás magyar nyelvre' : 'Switch to English')
watch(locale, value => { usedLocale.value = value })
onMounted(()=>{
  emit('newLocale', usedLocale.value)
})
//if user changes Locale setting in the menu, set "locale" to the newly selected locale in localStorage and reload the page
watch(usedLocale, (newLocale) => {
  emit('newLocale', newLocale)
  
})
</script>
<template>
  <div class="flex h-full min-h-12 w-full items-center justify-start gap-2 p-0">
      <MaterialIcon class="hidden text-xl! text-muted! font-normal! md:inline-flex" icon="translate"/>
      <Button
        class="mobile-language-button"
        severity="secondary"
        :aria-label="nextLanguageLabel"
        :title="nextLanguageLabel"
        @click="usedLocale = nextLocale"
      >
        <NationalFlag :code="nextLocale.split('-')[1]?.toLowerCase() ?? ''" />
      </Button>
      <SelectButton
        class="desktop-language-switch"
      :allow-empty="false"
        v-model="usedLocale"
        :options="availableLocales"
        optionLabel="value"
        size="small"
        :aria-label="$t('language')"
      >
        <template #option="slotProps">
          <NationalFlag :code="slotProps.option.split('-')?.[1].toLowerCase()"/>
        </template> </SelectButton
    ></div>
</template>

<style scoped>
.mobile-language-button {
  display: none;
}
@media (max-width: 767px) {
  .mobile-language-button {
    display: inline-flex;
    min-width: 2.75rem;
    min-height: 2.75rem;
    padding: 0.5rem;
  }
  .desktop-language-switch {
    display: none;
  }
}
</style>
