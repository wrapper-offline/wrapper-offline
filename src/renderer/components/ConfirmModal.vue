<script setup lang="ts">
import BaseModal from "./BaseModal.vue";
import Button from "./controls/Button.vue";

const emit = defineEmits<{
	close: [boolean]
}>();
const props = withDefaults(defineProps<{
	invertPrimary?: boolean
}>(), {
	invertPrimary: false
});

</script>

<template>
	<BaseModal class="app_info_container" @click-outside="emit('close')">
		<template #heading><slot name="heading"></slot></template>

		<slot></slot>

		<template #foot>
			<Button :primary="!invertPrimary" @click="$emit('close', true)">Continue</Button>
			<Button :primary="invertPrimary" @click="$emit('close', false)">Cancel</Button>
		</template>
	</BaseModal>
</template>
