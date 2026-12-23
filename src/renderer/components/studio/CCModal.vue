<script setup lang="ts">
import Button from "../controls/Button.vue";
import CCObject from "../CCObject.vue";
import BaseModal from "../BaseModal.vue";
import { onMounted, onUnmounted, useTemplateRef } from "vue";

type CCObjectType = InstanceType<typeof CCObject>;

const emit = defineEmits<{
	close: []
	charSaved: [string]
}>();
const { show = true } = defineProps<{
	show?: boolean
}>();

const ccObject = useTemplateRef<CCObjectType>("cc-object");

/**
 * resets the cc object and emits the `close` event
 */
function exit() {
	ccObject?.value?.reset();
	emit("close");
}

/**
 * called when a character has been saved to the server
 * emits `charSaved` event and exits
 * @param id character id
 */
function charSaved(id:string) {
	emit("charSaved", id);
	exit();
}

/**
 * initializes the cc object on a new char
 * @param themeId cc theme id
 */
function createCharacter(themeId:string, bs:string) {
	ccObject.value?.createCharacter(themeId, bs);
}

/**
 * initializes the cc object on a character
 * @param themeId cc theme id
 * @param assetId character id
 */
function copyCharacter(themeId:string, assetId:string) {
	ccObject.value?.copyCharacter(themeId, assetId);
}

/**
 * called on keypress, checks for escape
 * emits close event
 * @param e keyboard event
 */
function escPress(e:KeyboardEvent) {
	if (e.key != "Escape") {
		return;
	}
	exit();
}

onMounted(() => {
	document.addEventListener("keydown", escPress);
});
onUnmounted(() => {
	document.removeEventListener("keydown", escPress);
});

defineExpose({ createCharacter, copyCharacter });

</script>

<template>
	<BaseModal class="cc_modal_container" :show="show">
		<template #subheading>Editing a video</template>
		<template #heading>Create a character</template>
		<template #head-right>
			<Button @click="exit">Close</Button>
		</template>

		<CCObject ref="cc-object" :strict-theme-upload="true" @char-saved="charSaved"/>
	</BaseModal>
</template>

<style scoped>
.cc_modal_container {
	background: #0000;
	backdrop-filter: none;
}
.cc_modal_container .modal {
	max-height: 100%;
}
.cc_modal_container .modal .contents {
	padding: 0 25px;
}

</style>
