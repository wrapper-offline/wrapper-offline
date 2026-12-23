<script setup lang="ts">
import {
	apiServer,
	type Params,
	staticPaths,
	staticServer,
	swfUrlBase,
	toAttrString
} from "../../utils/AppInit";
import BaseModal from "../BaseModal.vue";
import Button from "../controls/Button.vue";
import { onMounted, onUnmounted, ref } from "vue";

const emit = defineEmits<{
	close: []
	saveVideo: []
}>();
const { show = true } = defineProps<{
	show?: boolean
}>();

let globalXml = "";
let params:Params = {
	flashvars: {
		isEmbed: "1",
		tlang: "en_US",
		isInitFromExternal: "1",
		startFrame: "0",
		autostart: "1",
		isPreview: "1",
		apiserver: apiServer + "/",
		storePath: staticServer + staticPaths.storeUrl + "/<store>",
		clientThemePath: staticServer + staticPaths.clientUrl + "/<client_theme>"
	},
	allowScriptAccess: "always",
	movie: ""
};
const showObject = ref(false);
const swfUrl = swfUrlBase + "/player.swf";

/**
 * initializes the player object
 * @param movieXml movie xml
 * @param startFrame frame to start from
 */
function displayPlayer(movieXml:string, startFrame:number) {
	globalXml = movieXml;
	params.movie = swfUrl;
	params.flashvars.startFrame = startFrame.toString();
	showObject.value = true;
}

function exitButton_click() {
	showObject.value = false;
	params.movie = "";
	params.flashvars.startFrame = "0";
	emit("close");
}

function saveButton_click() {
	exitButton_click();
	emit("saveVideo");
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
	exitButton_click();
}

onMounted(() => {
	document.addEventListener("keydown", escPress);
	//@ts-ignore
	window.retrievePreviewPlayerData = function () {
		const movieXml = globalXml.slice();
		globalXml = "";
		return movieXml;
	}
});
onUnmounted(() => {
	document.removeEventListener("keydown", escPress);
	//@ts-ignore
	delete window.retrievePreviewPlayerData;
});

defineExpose({ displayPlayer });

</script>

<template>
	<BaseModal class="preview_container" :show="show">
		<template #subheading>Editing a video</template>
		<template #heading>Video preview</template>

		<object v-if="showObject" id="player_object" :src="swfUrl" type="application/x-shockwave-flash" width="640" height="360">
			<param v-for="[name, param] of Object.entries(params)" :name="name" :value="toAttrString(param)"/>
		</object>

		<template #foot>
			<Button @click="exitButton_click">Exit preview</Button>
			<Button primary @click="saveButton_click">Save</Button>
		</template>
	</BaseModal>
</template>

<style scoped>
.preview_container {
	background: #0000;
	backdrop-filter: none;
}
#player_object {
	display: block;
	margin: auto;
	width: 640px;
	height: 360px;
}

</style>
