<script setup lang="ts">
import { ToggleSwitch } from 'primevue'
import { onMounted, ref, watch } from 'vue'
import MaterialIcon from './MaterialIcon.vue'
const lightMode = ref<boolean>()
onMounted(() => {
  lightMode.value = localStorage.getItem('theme')=='theme-light' ? true : false
  if (!lightMode.value) {
      document.documentElement.classList.add('theme-dark');
      document.documentElement.classList.remove('theme-light');
    } else {
      document.documentElement.classList.add('theme-light');
      document.documentElement.classList.remove('theme-dark');
    }
  
  watch(lightMode, () => {
    if (!lightMode.value) {
      document.documentElement.classList.add('theme-dark');
      document.documentElement.classList.remove('theme-light');
    } else {
      document.documentElement.classList.add('theme-light');
      document.documentElement.classList.remove('theme-dark');
    }
    localStorage.setItem('theme', lightMode.value?'theme-light':'theme-dark')
  })
})
</script>
 
<template>
 
      <div class="flex h-full min-h-12 flex-row items-center gap-1 px-1 sm:gap-2 sm:px-2">
 
        <MaterialIcon class="hidden !text-xl !text-muted !font-normal sm:inline-flex" :icon="lightMode?'light_mode':'dark_mode'"/>
        <ToggleSwitch v-model="lightMode" />
      </div>
 
</template>
