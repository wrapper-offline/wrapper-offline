<script setup lang="ts">
defineOptions({
	inheritAttrs: false
});
const model = defineModel<string>();

</script>

<template>
	<div class="text_area_input">
		<textarea v-model="model" v-bind="$attrs"></textarea>
	</div>
</template>

<style scoped>
.text_area_input {
	background: #fff;
	border: 1px solid #cacad4;
	box-shadow: inset 0 1px 1px #0000001f;
	border-radius: 3px;
}
.text_area_input textarea {
	background: #0000;
	border: none;
	color: inherit;
	line-height: 1.15;
	padding: 6px 4px 2px;
	resize: none;
	height: 100%;
	width: 100%;
}
.text_area_input textarea:focus {
	outline: none;
}

html.dark .text_area_input {
	background: hsl(250deg 10% 20%);
	border-color: hsl(250deg 10% 24%);
}

</style>
