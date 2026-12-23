<script setup lang="ts">
import CheckboxInput from "./controls/CheckboxInput.vue";
import { Flow } from "../interfaces/DataList";
import { inject, ref } from "vue";
import FolderIconFilled from "./icons/FolderIconFilled.vue";

export interface FrontendFolder {
	id: string,
	title: string,
	color: number,
	size: number,
	folder?: string
};

const emit = defineEmits<{
	delete: [],
	click: [],
	ctrlClick: [],
	dblClick: [],
	shiftClick: [],
}>();
const props = defineProps<{
	checked: boolean,
	entry: FrontendFolder
}>();
defineExpose({ id:props.entry.id });

const columns = inject<string[]>("columnKeys", []);
const { flow } = inject("flow", { flow:ref(Flow.List) });

function entryElem_click() {
	emit("click");
}
function entryElem_ctrlClick() {
	emit("ctrlClick");
}
function entryElem_dblClick() {
	emit("dblClick");
}
function entryElem_shiftClick() {
	emit("shiftClick");
}
function deleteBtn_click() {
	emit("delete");
}

/**
 * returns a fixed date string for a movie
 * @param entry movie object
 */
function entryInfo(key:string) {
	switch (key) {
		default:
			return (props.entry as any)[key] || "";
	}
}

</script>

<template>
	<div
		v-if="flow == Flow.Grid"
		class="dl_cell folder"
		:class="{ checked }"
		draggable="true"
		@dblclick="entryElem_dblClick"
		@click.ctrl.exact="entryElem_ctrlClick"
		@click.shift.exact="entryElem_shiftClick"
		@click.exact="entryElem_click">
		<div class="img_row">
			<FolderIconFilled :color="entry.color"/>
			<div class="actions hidden">
				<template v-if="entry.folder != 'api'">
					gfys
				</template>
			</div>
		</div>
		<div class="text_row">
			<span :title="entryInfo('title')" v-html="entryInfo('title')"></span>
			<span>{{ entryInfo('size') }} items</span>
		</div>
	</div>

	<tr
		v-else
		class="dl_row folder"
		:class="{ checked }"
		draggable="true"
		@dblclick="entryElem_dblClick"
		@click.ctrl.exact="entryElem_ctrlClick"
		@click.shift.exact="entryElem_shiftClick"
		@click.exact="entryElem_click">
		<td class="hidden">
			<CheckboxInput
				v-bind:model-value="checked"
				@update:model-value="entryElem_ctrlClick"
				@dblclick.stop
				@click.stop/>
		</td>
		<td v-for="columnId in columns" :class="{ title:columnId == 'title' }">
			<template v-if="columnId == 'title'">
				<FolderIconFilled :color="entry.color"/>
				<span :title="entryInfo('title')">{{ entryInfo("title") }}</span>
			</template>
			<span v-else>{{ entryInfo(columnId) }}</span>
		</td>
		<td class="actions hidden" @click.stop>
			
		</td>
	</tr>
</template>

<style scoped>
@import url(../css/data_list_data.css);

.dl_row.folder td.title svg {
	height: calc(var(--scale) - 20px);
}

.dl_cell.folder svg {
	padding: 10px;
	width: calc(4 * var(--scale) - 2px);
	height: calc(3 * var(--scale) - 2px);
}

</style>
