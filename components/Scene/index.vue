<script setup lang="ts">
import Stage from '@/engine/Stage';

const webgl: Ref<HTMLDivElement | null> = ref(null);

onMounted(async () => {
  if (webgl.value !== null) {
    Stage.initialize(webgl.value);
  }
});
</script>

<template>
  <div class="webgl_container" ref="webgl" />
</template>
