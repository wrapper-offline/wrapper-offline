<script setup lang="ts">
import { apiServer } from "../utils/AppInit";
import BaseModal from "./BaseModal.vue";
import Button from "./controls/Button.vue";
import { onMounted, onUnmounted, ref } from "vue";
import TextInput from "./controls/TextInput.vue";
import type { Movie } from "../interfaces/Movie.ts";
import TextAreaInput from "./controls/TextAreaInput.vue";

const emit = defineEmits<{
	close: []
	update: [Partial<Movie>]
}>();
const props = defineProps<{
	movie: Movie
}>();
const titleModel = ref(props.movie.title);
// const tagsModel = ref(""); // TODO
const descModel = ref(props.movie.description);

/**
 * closes the popup and saves any changes if they occured
 * @param save should the edits be saved
 */
function ok_click() {
	const newTitle = titleModel.value.trim();
	if (newTitle != props.movie.title)
		updateAssetInfo({ title: newTitle });
	emit("close");
}

async function updateAssetInfo(newInfo:Partial<Movie>) {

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
		<template #heading>Video properties</template>

		<div class="asset_data_left">
			<div class="image_container">
				<img
					:src="`${apiServer}/file/movie/thumb/${movie.id}`"
					alt="thumbnail"/>
			</div>
		</div>
		<div class="asset_data_right">
			<div class="form">
				<label>Title</label>
				<TextInput v-model="titleModel"/>
				<!-- <label>Tags</label>
				<TextInput v-model="tagsModel"/> -->
				<label>Description</label>
				<TextAreaInput rows="3" v-model="descModel"/>
			</div>
			<table>
				<tbody>
					<tr>
						<td>ID:</td>
						<td>{{ movie.id }}</td>
					</tr>
					<tr>
						<td>Duration:</td>
						<td>{{ movie.duration }}</td>
					</tr>
				</tbody>
			</table>
		</div>

		<template #foot>
			<Button primary @click="ok_click">OK</Button>
			<Button @click="emit('close')">Close</Button>
		</template>
	</BaseModal>
</template>

<style scoped>
:global(.asset_data_container .contents) {
	display: flex;
	overflow: hidden;
	padding: 15px;
	width: 620px;
}

/* asset preview */
.asset_data_left {
	margin-right: 12px;
	width: 180px;
}
.asset_data_left .image_container {
	border: 1px solid hsl(240 12% 76%);
	border-radius: 4px;
	padding: 4px;
}
.asset_data_left .image_container img {
	border-radius: 2px;
	user-select: none;
	-webkit-user-drag: none;
	display: block;
	width: 100%;
}

/* information column */
.asset_data_right {
	flex-grow: 1;
}
.asset_data_right .form {
	border-bottom: 1px solid hsl(240 12% 76%);
	margin-bottom: 10px;
	padding-bottom: 10px;
}
.asset_data_right label {
	color: hsl(218deg 10% 56%);
	user-select: none;
    display: block;
    margin-bottom: 2px;
}
.asset_data_right .text_input,
.asset_data_right .text_area_input {
	margin-bottom: 10px;
}
.asset_data_right table {
	margin: 0 0 4px;
	width: 100%;
}
.asset_data_right table tr>td {
	padding: 1px 6px;
}
.asset_data_right table tr>td:nth-child(1) {
	color: hsl(218deg 10% 56%);
	user-select: none;
	text-align: right;
	padding-right: 4px;
	width: 20%;
}
.asset_data_right table tr>td:nth-child(2) {
	padding-left: 4px;
}
.asset_data_right table tr>td:hover {
	background: hsl(257 14% 96.5%);
	cursor: default;
}

html.dark .asset_data_left .image_container,
html.dark .asset_data_right .form {
	border-color: hsl(250deg 11% 26%);
}

html.dark .asset_data_right table tr>td:hover {
	background: hsl(250 10% 17.5%);
}

</style>
