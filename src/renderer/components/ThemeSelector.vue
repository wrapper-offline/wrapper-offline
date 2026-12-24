<script setup lang="ts">
import Button from "./controls/Button.vue";
import BaseModal from "./BaseModal.vue";
import { onMounted, ref } from "vue";
import { type Theme, useSortedList } from "../composables/useThemeList";

const emit = defineEmits<{
	close: []
	themeClick: [string]
}>();

const props = defineProps<{
	ccFilter?: boolean
}>();
const themeList = ref<Theme[][]>([]);

onMounted(async () => {
	themeList.value = await useSortedList(props.ccFilter);
});

</script>

<template>
	<BaseModal class="theme_container">
		<template #subheading><slot name=subheading></slot></template>
		<template #heading>Select a theme</template>

		<div class="row" v-for="column in themeList">
			<div v-for="theme in column"
				class="theme"
				:data-id="theme.id"
				@click="$emit('themeClick', theme.id)">
				<img class="banner" :src="`/img/themes/banners/${theme.id}.webp`" alt=""/>
				<img class="icon" :src="`/img/themes/icons/${theme.id}.webp`" alt=""/>
				{{ theme.name }}
			</div>
		</div>
		
		<template #foot>
			<Button @click="emit('close')">Cancel</Button>
		</template>
	</BaseModal>
</template>

<style>
@import "../css/theme_sel_popup.css";

</style>
