<script setup lang="ts">
import type { Asset } from '../interfaces/Asset';

const props = defineProps<{
	entry: Asset | string
}>();
const isSingular = !Array.isArray(props.entry);

</script>

<template>
	<div v-if="!isSingular" class="data_list_options">
	</div>
</template>

<style scoped>
@import url(../css/data_list_options.css);

</style>
