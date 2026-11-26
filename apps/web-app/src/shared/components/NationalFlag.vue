<script setup lang="ts">
import { computed } from 'vue';
import hungarianFlag from '../../assets/flag-hu.svg';
import britishFlag from '../../assets/flag-gb.svg';

const props = defineProps<{ code: string }>();
const flagUrl = computed(() => props.code.toLowerCase() === 'hu' ? hungarianFlag : britishFlag);
</script>

<template>
  <img :src="flagUrl" :alt="code.toUpperCase()" class="h-5 w-8 object-contain" />
</template>
