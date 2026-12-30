<script setup lang="ts" generic="Entry extends DataListEntry">
import CheckboxInput from "./controls/CheckboxInput.vue";
import {
	type Component,
	type ComponentInstance,
	computed,
	inject,
	onMounted,
	reactive,
	ref,
	type ShallowRef,
	useTemplateRef,
	shallowRef,
	watch
} from "vue";
import {
	type Columns,
	type DataListEntry,
	type EntryKey,
	Flow,
	type Folder
} from "../interfaces/DataList";
import locale from "../locale/en_US";
import { useScreenWidth } from "../composables/useScreenWidth";
import DataListFolder from "./DataListFolder.vue";
import { useElementBounding } from "@vueuse/core";

const emit = defineEmits<{
	/** emitted when a column has been resized. [id, new width] */
	columnResize: [EntryKey<Entry>, number]
	/** id of the new entry field to sort by */
	sortChange: [EntryKey<Entry>]
	enterFolder: [string]
	entryDblClick: [string]
	/** event, entry id */
	entryContextmenu: [PointerEvent, string]
}>();
const props = defineProps<{
	data: ShallowRef<{
		folders: Folder[],
		entries: Entry[]
	}>,
	columns: Columns<Entry>,
	/** [key to sort by, descending] */
	sort: [EntryKey<Entry>, boolean],
	dataComponent: Component,
	optionsComponent: Component
}>();

const listRows = useTemplateRef<ComponentInstance<Component>[]>("list-row");
const selection = reactive<{
	anchor: number,
	entries: string[]
}>({
	anchor: 0,
	entries: []
});
const allSelected = computed(() => 
	selection.entries.length == props.data.value.entries.length && 
	props.data.value.entries.length > 0);

/**
 * resets list of selected entries
 */
function resetSelection() {
	selection.anchor = 0;
	selection.entries = [];
}

/** resets if everything is selected, otherwise selects all */
function selectAll_click() {
	if (allSelected.value) {
		resetSelection();
	} else {
		selection.entries = props.data.value.entries.map(v => v.id);
	}
}

/**
 * called when a movie is deleted, removes it from list
 * @param ids movie ids
 */
function entry_delete(ids:string[]) {
	for (const id of ids) {
		const entryI = props.data.value.entries.findIndex((v) => v.id == id);
		props.data.value.entries.splice(entryI, 1);
		const selI = selection.entries.findIndex((v) => v == id);
		selection.entries.splice(selI, 1);
	}
}

/**
 * clears previous selection and selects the entry
 * @param id entry id
 */
function entry_click(id:string) {
	selection.anchor = 0;
	selection.entries = [id];
}

/**
 * clears previous selection and selects the folder
 * @param id folder id
 */
function folder_click(id:string) {
	selection.anchor = 0;
	selection.entries = [id];
	// emit("enterFolder", id);
}

/**
 * removes/adds an entry to the selection
 * @param id entry id
 */
function entry_ctrlClick(id:string) {
	const oI = selection.entries.indexOf(id);
	if (oI > -1) { // already selected
		selection.entries.splice(oI, 1);
		if (oI - 1 < selection.entries.length - 1) {
			selection.anchor = 0;
		} else {
			selection.anchor = oI - 1;
		}
	} else {
		selection.entries.push(id);
		selection.anchor = selection.entries.length - 1;
	}
}

/**
 * clears selection
 */
function entry_dblClick(id:string) {
	resetSelection();
	emit("entryDblClick", id);
}

/**
 * selects anything between the entry and the anchored selection
 * @param id entry id
 */
function entry_shiftClick(id:string) {
	if (!listRows.value) {
		return;
	}

	const anchoredId = selection.entries[selection.anchor];
	if (typeof anchoredId == "undefined") { // nothing is selected
		selection.entries = [id];
		selection.anchor = 0;
		return;
	}
	selection.entries = [anchoredId];
	selection.anchor = 0;
	const indices:number[] = [];
	for (let i = 0; i < listRows.value.length; i++) {
		const elem = listRows.value[i];
		if (!elem) {
			continue;
		}
		if (elem.id == anchoredId) {
			indices[0] = i;
		}
		if (elem.id == id) {
			indices[1] = i;
		}
	}
	if (
		typeof indices[0] == "undefined" ||
		typeof indices[1] == "undefined"
	) {
		return;
	}
	indices.sort((a, b) => a - b);
	for (let i = indices[0]; i <= indices[1]; i++) {
		const id = listRows.value[i]?.id;
		if (typeof id == "undefined" || id == anchoredId) continue;
		selection.entries.push(id);
	}
}

function entry_contextmenu(e:PointerEvent, id:string) {
	emit("entryContextmenu", e, id);
}

/**
 * selects all on Ctrl+A, inverts selection on Ctrl+Shift+A 
 * @param e keyboard event
 */
function ctrlADown(e:KeyboardEvent) {
	if (!e.ctrlKey || e.key.toLowerCase() != "a" || !listRows.value) {
		return;
	}
	e.preventDefault();
	e.stopPropagation();
	const invert = e.shiftKey;
	if (invert) {
		const entries = [];
		for (const entry of props.data.value.entries) {
			if (!entry) {
				return;
			}
			if (!selection.entries.includes(entry.id)) {
				entries.push(entry.id);
			}
		}
		selection.anchor = 0;
		selection.entries = entries;
	} else {
		if (!allSelected.value) {
			selection.entries = props.data.value.entries.map(v => v.id);
		}
	}
}

function addListeners() {
	document.addEventListener("keydown", ctrlADown);
}

function removeListeners() {
	document.removeEventListener("keydown", ctrlADown);
}

const columnKeys = inject<EntryKey<Entry>[]>("columnKeys", []);
const { flow } = inject("flow", { flow:ref(Flow.List) });
const { scale } = inject("scale", { scale:ref(60) });

const screenWidth = useScreenWidth();
const columnWidths = computed(() => {
	const widths:Columns<Entry> = {};
	const isGrid = flow.value == Flow.Grid;
	for (const k in props.columns) {
		const width = props.columns[k as keyof Columns<Entry>] as number;
		widths[k as keyof Columns<Entry>] = isGrid ?
			150 : calculateWidth(width);
	}
	return widths;
});

/**
 * calculates the width of a column based on the screen width
 * if the screen is wider than 1200px, the column will be adjusted
 * to take up more space
 */
function calculateWidth(width:number) {
	return (screenWidth.value > 1200) ? 
		~~(width * screenWidth.value / 1200) : width;
}

/**
 * emits an event requesting the parent to resort the list
 * @param key entry key to sort by
 */
function column_click(key:EntryKey<Entry>) {
	emit("sortChange", key);
}

/**
 * resizes the columns on mousemove and emits the resize
 * event on mouseup
 * @param e mouse event
 * @param key column key
 */
function dragger_down(e:MouseEvent, key:EntryKey<Entry>) {
	const dragger = e.currentTarget as HTMLDivElement | null;
	const column = dragger?.parentElement;
	const startX = e.clientX;
	const startWidth = props.columns[key];
	if (!dragger || !column || !startWidth) {
		// this shouldn't even be possible but TS nags me if i don't check
		return;
	}
	document.body.classList.add("col_resize");
	dragger.classList.add("active");
	let width = startWidth;
	const moveCb = (moveE2:MouseEvent) => {
		let dx = moveE2.clientX - startX;
		if (screenWidth.value > 1200) {
			dx = ~~(dx / (screenWidth.value / 1200));
		}
		width = startWidth + dx;
		width = Math.max(startWidth + dx, 90);
		width = Math.min(width, 400);
		const tmi = calculateWidth(width);
		column.style.width = tmi + "px";
		dragger.style.marginLeft = (tmi - 10) + "px";
	};
	window.addEventListener("mousemove", moveCb);
	window.addEventListener("mouseup", () => {
		window.removeEventListener("mousemove", moveCb);
		document.body.classList.remove("col_resize");
		dragger.classList.remove("active");
		emit("columnResize", key, width);
	});
}

const LIST_OVERSCAN = 8;
const GRID_X_MARGIN = 25;
const GRID_Y_MARGIN = 20;

const scrollableParent = ref<HTMLElement | null>(null);
const { top:spTop, height:spHeight } = useElementBounding(scrollableParent);

const tbody = useTemplateRef("dl-tbody");
const { top:tbodyTop, width:tbodyWidth } = useElementBounding(tbody);

const sampleCell = useTemplateRef("sample-cell")
const rowHeight = computed(() => {
	if (flow.value == Flow.Grid) {
		if (!sampleCell.value?.$el) {
			return 1;
		}
		return sampleCell.value.$el.offsetHeight + GRID_Y_MARGIN;
	} else {
		return scale.value;
	}
});

const maxVisibleRows = computed(() => {
	return Math.ceil(spHeight.value / rowHeight.value);
});
const numColumns = computed(() => {
	return flow.value == Flow.Grid ?
		Math.floor((tbodyWidth.value - GRID_X_MARGIN) / (4 * scale.value + GRID_X_MARGIN)) :
		1;
});

const topMargin = ref(0);
const bottomMargin = ref(0);
const visibleData = shallowRef<{
	folders: Folder[],
	entries: Entry[]
}>({
	folders: [],
	entries: []
});

function refreshVisibleData() {
	if (!tbody.value || !parent) {
		return;
	}
	const numFolders = props.data.value.folders.length;
	const numEntries = props.data.value.entries.length;
	const numItems = numFolders + numEntries;
	const numRows = numItems / numColumns.value;

	const offsetTop = tbodyTop.value - spTop.value;
	const topmostRow = Math.floor(-offsetTop / rowHeight.value);
	const firstVisibleRow = Math.max(0, topmostRow - LIST_OVERSCAN);
	const lastVisibleRow = Math.min(numItems, topmostRow + maxVisibleRows.value + LIST_OVERSCAN);
	const firstVisibleEntry = firstVisibleRow * numColumns.value;
	const lastVisibleEntry = (lastVisibleRow + 1) * numColumns.value - 1;

	let folderStart = 0, folderEnd = 0;
	let entryStart = 0, entryEnd = 0
	if (firstVisibleEntry < numFolders) {
		folderStart = firstVisibleEntry;
	} else {
		folderStart = numFolders;
		entryStart = firstVisibleEntry - numFolders;
	}
	if (lastVisibleEntry < numFolders) {
		folderEnd = lastVisibleEntry;
	} else {
		folderEnd = numFolders;
		entryEnd = lastVisibleEntry;
	}

	topMargin.value = firstVisibleRow * rowHeight.value;
	bottomMargin.value = (numRows - lastVisibleRow) * rowHeight.value;
	visibleData.value = {
		folders: props.data.value.folders.slice(folderStart, folderEnd),
		entries: props.data.value.entries.slice(entryStart, entryEnd),
	};
}

function findScrollableParent(element:HTMLElement): HTMLElement | null {
	if (element.scrollHeight > element.clientHeight) {
		return element;
	} else if (element.parentElement) {
		return findScrollableParent(element.parentElement)
	}
	return null;
}

watch(
	[
		props.data,
		tbodyTop,
		spHeight,
		scale
	],
	refreshVisibleData
);

const container = useTemplateRef("dl-container");
onMounted(() => {
	if (!container.value) {
		return null;
	}
	scrollableParent.value = findScrollableParent(container.value);
});

defineExpose({ resetSelection });

</script>

<template>
	<div
		ref="dl-container"
		class="dl_container"
		:class="[{
			select_mode: selection.entries.length > 0
		}, flow == Flow.List ? 'list' : 'grid']"
		@click.self="resetSelection"
		@mouseover="addListeners"
		@mouseout="removeListeners">

		<table class="data_list">
			<thead class="list_head">
				<tr>
					<th class="static side_padding">
						<CheckboxInput
							ref="select-all-box"
							v-bind:model-value="allSelected"
							@update:model-value="selectAll_click"/>
					</th>

					<template v-if="selection.entries.length > 0">
						<th
							v-for="key, index of columnKeys" 
							:key="key"
							class="static"
							:style="{
								width: columnWidths[key] + 'px'
							}">
							<span v-if="index == 0">{{ selection.entries.length }} selected</span>
						</th>

						<th class="static">
							<component
								:is="optionsComponent"
								:entry="selection.entries"
								@entry-delete="entry_delete"/>
						</th>
					</template>

					<template v-else>
						<th
							v-for="key of columnKeys" 
							:key="key"
							class="column"
							:class="{
								active: sort[0] == key,
								desc: sort[1]
							}"
							:style="{
								width: columnWidths[key] + 'px'
							}"
							@click.self="column_click(key as EntryKey<Entry>)">
							{{ locale.list.column_name?.[key as keyof typeof locale.list.column_name] ?? key }}
							<div
								v-if="flow == Flow.List"
								class="dragger"
								:style="{ marginLeft: (columnWidths[key] || 0) - 10 + 'px' }"
								@click.prevent.stop.self
								@mousedown.stop.prevent="(e) => dragger_down(e, key as EntryKey<Entry>)">
							</div>
						</th>
						<th class="static"></th>
					</template>
				</tr>
			</thead>

			<tbody ref="dl-tbody">
				<div class="spacer" :style="{
					height: topMargin + 'px'
				}"></div>

				<DataListFolder
					v-for="folder in visibleData.folders"
					:key="folder.id"
					:entry="folder"
					:checked="false"
					@click="folder_click(folder.id)"/>

				<component :is="dataComponent"
					v-for="entry in visibleData.entries"
					:key="entry.id"
					:entry="entry"
					:checked="selection.entries.includes(entry.id)"
					ref="list-row"
					@delete="entry_delete([ entry.id ])"
					@click="entry_click(entry.id)"
					@ctrl-click="entry_ctrlClick(entry.id)"
					@dbl-click="entry_dblClick(entry.id)"
					@shift-click="entry_shiftClick(entry.id)"
					@contextmenu="entry_contextmenu($event, entry.id)"/>

				<!-- sample cell used to get the row height on grid views -->
				<DataListFolder
					ref="sample-cell"
					:entry="{
						id: 'sample',
						title: 'hot damn',
						color: 20200418,
						size: 43,
					}"
					:checked="false"
					:style="{
						position: 'absolute',
						visibility: 'hidden',
						pointerEvents: 'none'
					}"/>

				<div class="spacer" :style="{
					height: bottomMargin + 'px'
				}"></div>
			</tbody>
		</table>		
	</div>
</template>

<style scoped>
.dl_container {
	background: repeating-linear-gradient(
		#0000 0,
		#0000 v-bind("scale + 'px'"),
		hsl(257 14% 96.5%) v-bind("scale + 'px'"),
		hsl(257 14% 96.5%) calc(v-bind("scale + 'px'") * 2)
	) 0 39px;
	position: relative;
	overflow-x: auto;
	overflow-y: hidden;
	min-height: 100%;
}

.data_list {
	--scale: v-bind("scale + 'px'");
	width: 100%;
}

.data_list tbody {
	transition: 0.08s var(--slide-anim);
	height: 100%;
}
/* extra space at the bottom */
.data_list tbody::after {
	content: "";
	display: block;
	height: 30px;
}

thead.list_head {
	background-color: hsl(252 16% 94%);
	border-bottom: 1px solid hsl(240 12% 76%);
	top: 0;
	height: 40px;
}

thead.list_head th {
	text-align: left;
}

thead.list_head .static {
	padding: 10px 6px;
	line-height: 15px;
}
thead.list_head .static.side_padding {
	width: 25px;
}

thead.list_head .column {
	color: hsl(218 14% 24%);
	border-radius: 4px 4px 0 0;
	transition: background 0.2s var(--button-anim);
	font-weight: normal;
	line-height: 15px;
	padding: 10px 6px;
}
thead.list_head .column.active {
	font-weight: bold;
}
thead.list_head .column.active::after {
	content: "🞃";
	opacity: 0.7;
	float: right;
	transform: translate(-2px, 0);
}
thead.list_head .column.active.desc::after {
	transform: translate(-2px, 0) rotate(180deg);
}
thead.list_head .column:hover {
	background: hsl(338 55% 91%);
	transition: none;
}

thead.list_head .dragger {
	cursor: col-resize;
	position: absolute;
	float: right;
	margin-top: -23px;
	width: 6px;
	height: 32px;
}
thead.list_head .dragger:hover,
thead.list_head .dragger.active {
	background: #489cf7a3;
	transition: background 0.1s ease-in;
}

.dl_container.list .data_list {
	display: table;
	border-collapse: collapse;
	border-spacing: 0;
	table-layout: fixed;
}

.dl_container.grid {
	background: #0000;
}
.dl_container.grid .select_mode_options .side_padding  {
	margin-left: max(0px, calc((100% - (38 * v-bind("scale + 'px'"))) / 2));
}
.dl_container.grid .data_list {
	display: block;
}
.dl_container.grid .data_list thead.list_head {
	padding: 0 max(0px, calc((100% - (38 * v-bind("scale + 'px'"))) / 2));
	display: block;
}
.dl_container.grid .data_list thead.list_head tr {
	display: block;
}
.dl_container.grid .data_list tbody {
	display: grid;
	grid-template-columns: repeat(auto-fill, calc(4 * v-bind("scale + 'px'")));
	column-gap: 25px;
	justify-content: space-evenly;
	margin: 0 auto;
	padding: 20px 25px 0;
	/* only allow 8 columns on the smallest possible size */
	max-width: calc(38 * v-bind("scale + 'px'"));
}
.dl_container.grid .data_list tbody .spacer {
	grid-column: 1 / -1;
}

.dl_container.load_state tbody {
	transition: none;
	transform: translateX(-40px);
	opacity: 0;
}

html.dark .dl_container:not(.grid) {
	background: repeating-linear-gradient(
		#0000 0,
		#0000 v-bind("scale + 'px'"),
		hsl(250 10% 17.5%) v-bind("scale + 'px'"),
		hsl(250 10% 17.5%) calc(v-bind("scale + 'px'") * 2)
	) 0 39px;
}
html.dark thead.list_head {
	background-color: hsl(250 9% 16%);
	border-color: hsl(250 9% 24%);
}
html.dark thead.list_head th {
	border-color: #32313f;
}
html.dark thead.list_head .column {
	color: hsl(0 0% 92%);
}
html.dark thead.list_head .column:hover {
	background: hsl(330 26% 21%);
}

</style>
