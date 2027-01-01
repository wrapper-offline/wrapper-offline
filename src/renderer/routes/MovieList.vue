<script setup lang="ts">
import { apiServer } from "../utils/AppInit";
import { type Columns, Flow, type EntryKey } from "../interfaces/DataList";
import {
	computed,
	provide,
	ref,
	shallowRef,
	triggerRef,
	useTemplateRef,
	watch
} from "vue";
import DataList from "../components/DataList.vue";
import type { Movie } from "../interfaces/Movie";
import MovieListData from "../components/MovieListData.vue";
import MovieListOptions from "../components/MovieListOptions.vue";
import Navbar from "../components/Navbar.vue";
import NavbarDataListSettings from "../components/NavbarDataListSettings.vue";
import { useStorage } from "@vueuse/core";
import { useRoute, useRouter } from "vue-router";
import MovieDataModal from "../components/MovieDataModal.vue";
import MovieCtxContent from "../components/MovieCtxContent.vue";
import ContextMenu from "../components/controls/ContextMenu.vue";
import openPlayerWindow from "../utils/openPlayerWindow.ts";
import ConfirmModal from "../components/ConfirmModal.vue";

const listTree = useTemplateRef("list-tree");
const onMovieDblclick = useStorage("onMovieDblclick", "play");
const route = useRoute();
const router = useRouter()

const columns = useStorage<Columns<Movie>>("movieListColumns", {
	"title": 250,
	"duration": 100,
	"date": 180
});
const columnKeys = computed(() => Object.keys(columns.value));
const flow = useStorage("movieListFlow", Flow.List);
const scale = useStorage("movieListScale", 60);
/** [key, descending] */
const sort = useStorage<[EntryKey<Movie>, boolean]>("movieListSort", ["title", true]);

const folder = ref<string>("");
const isLoading = ref(true);
const proppedEntry = ref<Movie | null>(null);
const deleteEntry = ref<Movie | null>(null);
const contextMenu = ref<{
	visible: boolean
	entry: Movie | null
	pos: { x:number, y:number }
}>({
	visible: false,
	entry: null,
	pos: {
		x: 0,
		y: 0
	}
});
const data = shallowRef<{
	folders: [],
	entries: Movie[]
}>({
	folders: [],
	entries: [],
});
const filteredData = computed(() => data);

provide("columnKeys", columnKeys);
provide("flow", {
	flow,
	updateFlow(value:Flow) {
		flow.value = value;
	}
});
provide("scale", {
	scale,
	updateScale(value:number) {
		scale.value = value;
	}
});

function resetList() {
	data.value = {
		folders: [],
		entries: [],
	};
}

/**
 * converts a timestamp string to the amount of seconds
 * @param time timestamp
 */
function timestampToSeconds(time:string) {
	const nums = time.split(":").map((v) => Number(v));
	for (const index in nums) {
		if (index == (nums.length - 1).toString()) {
			return nums[index];
		}
		nums[Number(index) + 1] += nums[index] * 60;
	}
	return 0;
}

/**
 * compares entry using the current sort setting
 * @param entry1 entry 1
 * @param entry2 entry 2
 */
function compareEntries(entry1:Movie, entry2:Movie): number {
	const sortBy = sort.value[0];
	const co = sort.value[1] ? 1 : -1;
	switch (sortBy) {
		case "id":
		case "title": {
			return co * entry1[sortBy].localeCompare(entry2[sortBy]);
		}
		case "duration": {
			// hehehehehe sex
			const secs1 = timestampToSeconds(entry1.duration);
			const secs2 = timestampToSeconds(entry2.duration);
			return co * (secs1 - secs2);
		}
		case "date": {
			const date1 = new Date(entry1.date);
			const date2 = new Date(entry2.date);
			return co * (+date1 - +date2);
		}
		default: {
			return 0;
		}
	}
}

function resizeColumn(key:EntryKey<Movie>, newWidth:number) {
	columns.value[key] = newWidth;
}

/** updates the sort setting and resorts the list */
function changeSort(key:EntryKey<Movie>) {
	if (sort.value[0] == key) {
		sort.value[1] = !sort.value[1];
	} else {
		sort.value = [key, true];
	}
	data.value.entries = data.value.entries.sort(compareEntries);
	triggerRef(data);
}

function entry_action(id:string, action:string) {
	switch(action) {
		case "play": {
			openPlayerWindow(id);
			break;
		}
		case "edit": {
			router.push(`/movies/edit/${id}`);
			break;
		}
		case "download": {
			const movie = data.value.entries.find(e => e.id == id);
			if (!movie) return;
			const elem = document.createElement("a");
			elem.setAttribute("download", movie.title + ".zip");
			// elem.href = apiServer + "/file/movie/file/" + idsAsArray().join(',');
			elem.href = apiServer + "/file/movie/file/" + id;
			elem.click();
			elem.remove();
			break;
		}
		case "delete": {
			const movie = data.value.entries.find(e => e.id == id);
			if (!movie) return;
			deleteEntry.value = movie;
		}
	}
}

function entry_contextmenu(e:PointerEvent, id:string) {
	const movie = data.value.entries.find(e => e.id == id);
	if (!movie) return;
	contextMenu.value.entry = movie;
	contextMenu.value.visible = true;
	contextMenu.value.pos.x = e.clientX;
	contextMenu.value.pos.y = e.clientY;
}

function ctxMenu_close() {
	contextMenu.value = {
		visible: false,
		entry: null,
		pos: {
			x: 0,
			y: 0
		}
	};
}

function ctxMenu_action(action:string) {
	if (!contextMenu.value.entry) return;
	switch (action) {
		case "play":
		case "edit":
		case "download": {
			entry_action(contextMenu.value.entry.id, action);
			break;
		}
		case "delete": {
			deleteEntry.value = contextMenu.value.entry;
			break;
		}
		case "properties": {
			proppedEntry.value = contextMenu.value.entry;
			break;
		}
	}
}

function entry_dblClick(id:string) {
	entry_action(id, onMovieDblclick.value);
}

async function deleteModal_close(confirm:boolean) {
	if (confirm && deleteEntry.value !== null) {
		const id = deleteEntry.value.id;
		console.log(id)
		const res = await fetch(apiServer + "/api/movie/delete", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				id
			})
		});
		if (!res.ok) {
			console.error("error occured");
			deleteEntry.value = null;
			return;
		}
		const assetIdx = data.value.entries.findIndex(e => e.id == id);
		data.value.entries.splice(assetIdx, 1);
		triggerRef(data);
	}
	deleteEntry.value = null;
}

function movieDataModal_close() {
	proppedEntry.value = null;
}

function movieDataModal_update(newInfo:Partial<Movie>) {
	if (proppedEntry.value === null) return;
	const assetId = proppedEntry.value.id;
	const assetIdx = data.value.entries.findIndex(e => e.id == assetId);
	if (assetIdx == -1) return;
	data.value.entries[assetIdx] = {
		...data.value.entries[assetIdx],
		...newInfo as Movie
	};
	triggerRef(data);
}

/**
 * initializes the list using either the movie or starter list
 * if a movie list is being loaded, it allows a folder to be specified
 * @param filter should the movie or starter list be loaded
 * @param folderId folder to load
 */
async function getMovieTree(folderId:string): Promise<{
	list_data: {
		folders: [],
		entries: Movie[],
	}
}>
async function getMovieTree(folderId?:string) {
	let url = `${apiServer}/api/movie/list`;
	if (folderId && folderId.length > 0) {
		url += `?folder=${folderId}`;
	}
	const res = await fetch(url);
	if (!res.ok) {
		return;
	}
	const json = await res.json();
	return {
		list_data: {
			folders: [],
			entries: json,
		}
	};
}

/**
 * loads the movie/starter list along with the relevant navbar entries
 */
async function loadMovieList() {
	const response = await getMovieTree(folder.value);
	data.value = response.list_data;
	data.value.entries = data.value.entries.sort(compareEntries);
	triggerRef(data);
	setTimeout(() => { // wait for thumbs to load
		isLoading.value = false;
	}, 20);
}

watch(
	() => route.params.folderId,
	async () => {
		if (listTree.value) {
			listTree.value.resetSelection();
		}
		resetList();
		folder.value = route.params.folderId as string || "";
		isLoading.value = true;
		await loadMovieList();
	},
	{ immediate:true }
);

</script>

<template>
	<div>
		<Navbar>
			<template #right>
				<NavbarDataListSettings new-folder/>
			</template>
		</Navbar>

		<div class="page_contents">
			<br/><br/><br/>new movie, recents<br/><br/><br/><br/>
			<DataList
				ref="list-tree"
				:class="{ load_state:isLoading }"
				:data="filteredData"
				:columns
				:sort
				:data-component="MovieListData"
				:options-component="MovieListOptions"
				@column-resize="resizeColumn"
				@sort-change="changeSort"
				@entry-action="entry_action"
				@entry-dblclick="entry_dblClick"
				@entry-contextmenu="entry_contextmenu"/>
			<MovieDataModal
				v-if="proppedEntry"
				:movie="proppedEntry"
				@close="movieDataModal_close"
				@update="movieDataModal_update"/>
			<ContextMenu v-if="contextMenu.visible && contextMenu.entry" :pos="contextMenu.pos" @close="ctxMenu_close">
				<MovieCtxContent :movie="contextMenu.entry" @action="ctxMenu_action"/>
			</ContextMenu>
			<ConfirmModal v-if="deleteEntry" @close="deleteModal_close">
				<template #heading>Delete video</template>
				Are you sure you want to delete this video? This cannot be undone.
			</ConfirmModal>
		</div>
	</div>
</template>

<style scoped>
:deep(.dl_cell.folder) svg {
	height: calc((((4 * var(--scale)) - 2px) / 16) * 9)
}

:deep(.dl_row.movie) td.title img,
:deep(.dl_row.folder) td.title svg {
	width: calc(((var(--scale) - 20px) / 9) * 16);
}

</style>
