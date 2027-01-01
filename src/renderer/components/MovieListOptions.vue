<script setup lang="ts">
import type { Movie } from "../interfaces/Movie";

const emit = defineEmits<{
	action: [string]
}>();
const props = defineProps<{
	entry: Movie | string[]
}>();
const isSingular = !Array.isArray(props.entry);

</script>

<template>
	<div class="data_list_options">
		<div
			v-show="isSingular"
			role="button"
			class="option"
			v-tooltip="'Play'"
			@click.stop.prevent="emit('action', 'play')">
			<i class="ico play"></i>
		</div>
		<div
			v-show="isSingular"
			role="button"
			class="option"
			v-tooltip="'Edit'"
			@click.stop.prevent="emit('action', 'edit')">
			<i class="ico brush"></i>
		</div>
		<div
			v-show="isSingular"
			role="button"
			class="option"
			v-tooltip="'Download'"
			@click.stop.prevent="emit('action', 'download')">
			<i class="ico download"></i>
		</div>
		<div
			v-show="isSingular"
			role="button"
			class="option"
			v-tooltip="'Delete'"
			@click.stop.prevent="emit('action', 'delete')">
			<i class="ico trash"></i>
		</div>
	</div>
</template>

<style scoped>
@import url(../css/data_list_options.css);

</style>
