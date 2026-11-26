<script setup lang="ts">
 
const props = defineProps<{
    icon:string,
    rotation?:number,
}>()
</script>
<template>
    <a class="material-symbols-rounded" :style="rotation?`rotate: ${{ rotation }}deg`:''">{{ props.icon }}</a>
</template>