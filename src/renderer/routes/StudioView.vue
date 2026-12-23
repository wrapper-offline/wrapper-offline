<script setup lang="ts">
import {
	apiServer,
	type Params,
	staticPaths,
	staticServer,
	swfUrlBase,
	toAttrString
} from "../utils/AppInit";
import AssetImporter from "../components/studio/importer/AssetImporter.vue";
import type { AssetStatus } from "../components/studio/importer/ImporterFile.vue";
import CCModal from "../components/studio/CCModal.vue";
import { computed, onMounted, onUnmounted, ref, toValue, useTemplateRef } from "vue";
import MoviePreviewModal from "../components/studio/MoviePreviewModal.vue";
import type StudioObject from "../interfaces/StudioObject";
import ThemeSelector from "../components/ThemeSelector.vue";
import { useRoute, useRouter } from "vue-router";
import { useStorage } from "@vueuse/core";
import CCThemeSelector from "../components/CCThemeSelector.vue";

type CCModalType = InstanceType<typeof CCModal>;
type MoviePreviewModalType = InstanceType<typeof MoviePreviewModal>;

const ccModal = useTemplateRef<CCModalType>("ccModal");
const previewModal = useTemplateRef<MoviePreviewModalType>("previewModal");
const router = useRouter();
const studio = useTemplateRef<StudioObject>("studio-object");

const showCCModal = ref(false);
const showImporter = ref(false);
const showPreviewer = ref(false);
const showObject = ref(false);
const showCCThemeSel = ref(false);
const showThemeSel = ref(false);

const popupMode = computed(() => showThemeSel.value ||
	showCCThemeSel.value ||
	showPreviewer.value ||
	showCCModal.value);

const widescreen = useStorage("widescreen", true);
let swfUrl:string;
let params:Params = {
	flashvars: {
		appCode: "go",
		collab: "0",
		ctc: "go",
		goteam_draft_only: "1",
		isLogin: "Y",
		isWide: widescreen.value ? "1" : "0",
		lid: "0",
		page: "",
		retut: "1",
		siteId: "go",
		tlang: "en_US",
		ut: "60",
		apiserver: apiServer + "/",
		storePath: staticServer + staticPaths.storeUrl + "/<store>",
		clientThemePath: staticServer + staticPaths.clientUrl + "/<client_theme>"
	},
	allowScriptAccess: "always"
};

/* cc callbacks */

function ccThemeSelected(themeId:string, bs:string) {
	showCCThemeSel.value = false;
	showCCModal.value = true;
	console.log(themeId, bs);
	ccModal.value?.createCharacter(themeId, bs);
}
function exitCCModal() {
	showCCThemeSel.value = false;
	showCCModal.value = false;
}
function charSaved(id:string) {
	if (!studio.value) {
		return;
	}
	studio.value.loadCharacterById(id);
}

/* importer callbacks */

function exitImporter() {
	showImporter.value = false;
	if (!studio.value) {
		return;
	}
	studio.value.importerStatus("clear");
}

/**
 * called when a file in the queue has progressed a step
 * this would update the cloud icon in the LVM
 */
function onImportStatusUpdate(status:AssetStatus) {
	if (!studio.value) {
		return;
	}
	switch (status) {
		case "uploading": {
			studio.value.importerStatus("processing");
			break;
		}
		case "error": {
			studio.value.importerStatus("clear");
			break;
		}
		case "finished": {
			studio.value.importerStatus("done");
		}
	}
}

/**
 * called when a in the importer queue has finished uploading
 */
function onImporterUploadSuccess(
	assetType: string,
	assetId: string,
	lvmObject: Record<string, string>
) {
	if (!studio.value) {
		return;
	}
	studio.value.importerUploadComplete(assetType, assetId, lvmObject);
}

/**
 * called when a user clicks the 'add to scene' button on an uploaded asset
 */
function onImportAddToScene(assetType:string, assetId:string) {
	if (!studio.value) {
		return;
	}
	studio.value.importerAddAsset(assetType, assetId);
}

/* preview callbacks */

function exitPreviewer() {
	showPreviewer.value = false;
}
function showSavePopup() {
	if (!studio.value) {
		return;
	}
	studio.value.onExternalPreviewPlayerPublish();
}

/**
 * called when a theme has been selected by the user
 * @param themeId theme id
 */
function themeSelected(themeId:string) {
	swfUrl = swfUrlBase + "/go_full.swf";
	params.flashvars.tray = themeId;
	params.movie = swfUrl;
	showThemeSel.value = false;
	showObject.value = true;
}

/** redirects to the main page */
function exit() {
	router.push("/");
}

onMounted(() => {
	let showTutorial = false;
	// @ts-ignore
	window.studioLoaded = function (arg) {
		console.log(arg)
	}
	//@ts-ignore
	window.interactiveTutorial = {
		neverDisplay: function() {
			return !showTutorial;
		}
	};
	//@ts-ignore
	window.quitStudio = function (skipAsk:boolean) {
		const shouldQuit = skipAsk || confirm("Are you sure you want to exit the studio? You may have unsaved changes.");
		if (shouldQuit) exit();
	};
	//@ts-ignore
	window.restartTutorial = function () {
		showTutorial = true;
		showObject.value = false;
		setTimeout(() => {
			showObject.value = true;
		}, 55);
	}
	//@ts-ignore
	window.initPreviewPlayer = function (movieXml:string, startFrame:number) {
		showPreviewer.value = true;
		showImporter.value = false;
		setTimeout(() => {
			if (!previewModal.value) {
				return;
			}
			previewModal.value.displayPlayer(movieXml, startFrame);
		}, 55);
	};
	//@ts-ignore
	window.createCharacter = function (themeId:string) {	
		showCCThemeSel.value = true;
		showImporter.value = false;
	}
	//@ts-ignore
	window.copyCharacter = function (themeId:string, assetId:string) {
		showCCModal.value = true;
		showImporter.value = false;
		if (!ccModal.value) {
			return;
		}
		ccModal.value.copyCharacter(themeId, assetId);
	}
	//@ts-ignore
	window.showImporter = function () {
		if (toValue(showImporter) == false) {
			showImporter.value = true;
		} else {
			showImporter.value = false;
		}
	};
});
onUnmounted(() => {
	// @ts-ignore
	delete window.studioLoaded;
	//@ts-ignore
	delete window.interactiveTutorial;
	//@ts-ignore
	delete window.quitStudio;
	//@ts-ignore
	delete window.restartTutorial;
	//@ts-ignore
	delete window.initPreviewPlayer;
	//@ts-ignore
	delete window.createCharacter;
	//@ts-ignore
	delete window.copyCharacter;
	//@ts-ignore
	delete window.showImporter;
});

/* get flashvars */
const route = useRoute();
let movieId = route.params.movieId as string | void;
if (movieId) {
	params.flashvars.movieId = movieId;
	themeSelected("MovieLibrary");
} else {
	let themeId = route.query.themeId as string | void;
	if (themeId) {
		themeSelected(themeId);
	} else {
		showThemeSel.value = true;
	}
}
</script>

<template>
	<div id="full_page_container" :class="{ popup_mode: popupMode }">
		<ThemeSelector
			v-if="showThemeSel"
			@close="exit"
			@theme-click="themeSelected">
			<template #subheading>Create a video</template>
		</ThemeSelector>
		<CCThemeSelector
			v-if="showCCThemeSel"
			@close="exitCCModal"
			@theme-click="ccThemeSelected"/>
		<main>
			<AssetImporter
				v-show="showImporter"
				@add-to-scene="onImportAddToScene"
				@exit-clicked="exitImporter"
				@status-updated="onImportStatusUpdate"
				@upload-success="onImporterUploadSuccess"/>
			<object v-if="showObject" id="studio_object" :src="swfUrl" type="application/x-shockwave-flash" ref="studio-object">
				<param v-for="[name, param] of Object.entries(params)" :name="name" :value="toAttrString(param)"/>
			</object>
		</main>
		<CCModal
			ref="ccModal"
			:show="showCCModal == true"
			@close="exitCCModal"
			@char-saved="charSaved"/>
		<MoviePreviewModal
			ref="previewModal"
			:show="showPreviewer == true"
			@close="exitPreviewer"
			@save-video="showSavePopup"/>
	</div>
</template>

<style scoped>
#full_page_container {
	padding: 0;
	width: 100%;
	height: 100%;
}
main {
	display: flex;
	width: 100%;
	height: 100%;
}
#studio_object {
	display: block;
	margin: auto;
	width: 100%;
	height: 100%;
}

/**
previewer is open
**/
#full_page_container.popup_mode {
	background: var(--popup-gradient-bg);
}
#full_page_container.popup_mode #studio_object {
	margin: 0;
	height: 1px;
}

</style>
