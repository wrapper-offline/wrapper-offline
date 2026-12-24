<script setup lang="ts">
import { apiServer } from "../utils/AppInit";
import type { Asset } from "../interfaces/Asset";
import AssetImage from "./AssetImage.vue";
import BaseModal from "./BaseModal.vue";
import Button from "./controls/Button.vue";
import { flattenAssetType } from "../utils/flattenAssetType";
import { formatDur } from "../utils/formatDur";
import locale from "../locale/en_US";
import { onMounted, onUnmounted, ref } from "vue";
import TextInput from "./controls/TextInput.vue";

const emit = defineEmits<{
	close: []
	update: [Partial<Asset>]
}>();
const props = defineProps<{
	asset: Asset
}>();
const titleModel = ref(props.asset.title);

/**
 * flattens the props type and returns its name
 * type: prop, subtype: video -> Video
 */
function flattenedTypeName() {
	const flatType = flattenAssetType(props.asset);
	return (locale.asset.flat_type_map as any)[flatType];
}

/**
 * closes the popup and saves any changes if they occured
 * @param save should the edits be saved
 */
function ok_click() {
	const newTitle = titleModel.value.trim();
	if (newTitle != props.asset.title)
		updateAssetInfo({ title: newTitle });
	emit("close");
}

async function updateAssetInfo(newInfo:Partial<Asset>) {
	emit("update", newInfo);
	const res = await fetch(apiServer + "/api_v2/asset/update/", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			data: {
				id: props.asset.id,
				title: newInfo.title,
			}
		})
	});
	if (!res.ok) {
		console.error("error occured");
		return;
	}
}

function escPress(e:KeyboardEvent) {
	if (e.key != "Escape") {
		return;
	}
	emit("close");
}
onMounted(() => document.addEventListener("keydown", escPress));
onUnmounted(() => document.removeEventListener("keydown", escPress));

</script>

<template>
	<BaseModal class="asset_data_container" @click-outside="emit('close')">
		<template #heading>Asset properties</template>

		<div class="asset_data">
			<div class="asset_data_left">
				<AssetImage class="image_container" :asset="asset" playable/>
			</div>
			<div class="asset_data_right">
				<TextInput v-model="titleModel"/>
				<table>
					<tbody>
						<tr>
							<td>ID:</td>
							<td>{{ asset.id }}</td>
						</tr>
						<tr>
							<td>Type:</td>
							<td>{{ flattenedTypeName() }}</td>
						</tr>
						<tr v-if="asset.type == 'sound'">
							<td>Duration:</td>
							<td>{{ formatDur(asset.duration) }}</td>
						</tr>
						<template v-if="asset.type == 'prop' && asset.subtype == 'video'">
							<tr>
								<td>Width:</td>
								<td>{{ asset.width }}px</td>
							</tr>
							<tr>
								<td>Height:</td>
								<td>{{ asset.height }}px</td>
							</tr>
						</template>
					</tbody>
				</table>
			</div>
		</div>

		<template #foot>
			<Button primary @click="ok_click">OK</Button>
			<Button @click="emit('close')">Close</Button>
		</template>
	</BaseModal>
</template>

<style scoped>
.asset_data_container .contents {
	min-width: 400px;
	max-width: 450px;
}

.asset_data {
	display: flex;
}

/* asset preview */
.asset_data .asset_data_left {
	flex-shrink: 0;
	margin-right: 8px;
	width: 160px;
	height: 170px;
}
.asset_data .asset_data_left .image_container {
	user-select: none;
	display: block;
	width: 160px;
	height: 170px;
}

/* information column */
.asset_data .asset_data_right h3 {
	margin: 0 0 4px 3px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	width: 250px;
}
.asset_data .asset_data_right table {
	margin: 0 0 4px;
}
.asset_data .asset_data_right table tr>td {
	padding: 1px 6px;
}
.asset_data .asset_data_right table tr>td:nth-child(1) {
	font-weight: bold;
	text-align: right;
	padding-right: 4px;
	min-width: 60px;
}
.asset_data .asset_data_right table tr>td:nth-child(2) {
	padding-left: 4px;
}
.asset_data .asset_data_right table tr>td:hover {
	background: #e3e2e9;
	cursor: default;
}

</style>
