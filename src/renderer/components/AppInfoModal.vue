<script setup lang="ts">
import BaseModal from "./BaseModal.vue";
import Button from "./controls/Button.vue";
import { wrapperVer } from "../utils/AppInit";
import { onMounted, onUnmounted } from "vue";

const emit = defineEmits<{
	close: []
}>();

/**
 * called on keypress, checks for escape
 * emits close event
 * @param e keyboard event
 */
function escPress(e:KeyboardEvent) {
	if (e.key != "Escape") {
		return;
	}
	emit("close");
}

onMounted(() => {
	document.addEventListener("keydown", escPress);
});
onUnmounted(() => {
	document.removeEventListener("keydown", escPress);
});

</script>

<template>
	<BaseModal class="app_info_container" @click-outside="emit('close')">
		<template #heading>About Wrapper</template>

		<div class="about">
			<img src="/img/logo_icon.svg"/>
			<div>
				<h1>Wrapper: Offline</h1>
				<h3>Version {{ wrapperVer }}</h3>

				<p>All original code written for Wrapper: Offline is<br/>
					distributed under the MIT license.</p>
				
				<div class="links">
					<a href="javascript:window.appWindow.openDiscord();">Discord</a>
					&bull;
					<a href="javascript:window.appWindow.openFAQ();">FAQ</a>
					&bull;
					<a href="javascript:window.appWindow.openGitHub();">GitHub</a>
					<br/>
					<a href="javascript:window.appWindow.openDataFolder();">Open data folder</a>
				</div>
			</div>
		</div>

		<template #foot>
			<Button @click="$emit('close')">Close</Button>
		</template>
	</BaseModal>
</template>

<style>
.app_info_container .about {
	display: flex;
	padding-bottom: 8px;
}
.app_info_container .about img {
	margin-right: 8px;
	width: 150px;
	height: 150px;
}
.app_info_container .about h1 {
	margin: 0 0 4px;
}
.app_info_container .about h3 {
	margin: 0 0 8px;
}
.app_info_container .about p {
	margin: 0 0 16px;
}
.app_info_container .about .links {
	text-align: center;
}
.app_info_container .about .links a {
	margin: 0 18px;
}

</style>
