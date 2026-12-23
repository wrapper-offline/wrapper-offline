<script setup lang="ts">
import type { Asset } from "../interfaces/Asset";
import AssetListOptions from "./AssetListOptions.vue";
import AssetImage from "./AssetImage.vue";
import { inject, ref } from "vue";
import { Flow, type EntryKey } from "../interfaces/DataList";
import { flattenAssetType } from "../utils/flattenAssetType";
import locale from "../locale/en_US";
import CheckboxInput from "./controls/CheckboxInput.vue";

const emit = defineEmits<{
	delete: []
	click: []
	ctrlClick: []
	dblClick: []
	shiftClick: []
}>();
const props = defineProps<{
	checked: boolean
	entry: Asset
}>();
defineExpose({ id:props.entry.id });

const columns = inject<EntryKey<Asset>[]>("columnKeys", []);
const { flow } = inject("flow", { flow:ref(Flow.List) });
const key = ref("assetlist-entry" + props.entry.id);
const showPreview = ref(false);

function entryElem_click() {
	emit("click");
}
function entryElem_ctrlClick() {
	emit("ctrlClick");
}
function entryElem_dblClick() {
	showPreview.value = true;
	emit("dblClick");
}
function entryElem_shiftClick() {
	emit("shiftClick");
}

/**
 * returns normalized asset info to be displayed
 * @param field id of field to return
 */
function entryInfo(field:EntryKey<Asset>): string {
	switch (field) {
		case "index": { return ""; }
		case "type": {
			const flatType = flattenAssetType(props.entry);
			//@ts-ignore
			return locale.asset.flat_type_map[flatType];
		}
		default: return (props.entry[field] || "").toString();
	}
}

</script>

<template>
	<div
		v-if="flow == Flow.Grid"
		class="dl_cell movie"
		:class="{ checked }"
		draggable="true"
		@dblclick="entryElem_dblClick"
		@click.ctrl.exact="entryElem_ctrlClick"
		@click.shift.exact="entryElem_shiftClick"
		@click.exact="entryElem_click">
			<div class="img_row">
				<AssetImage :asset="entry"/>
				<span class="duration">{{ entryInfo('id') }}</span>
				<div class="actions hidden">
					<AssetListOptions :entry="entry"/>
				</div>
			</div>
			<div class="text_row">
				<span :title="entryInfo('title')">{{ entryInfo('title') }}</span>
				<span>{{ entryInfo('type') }}</span>
			</div>
	</div>

	<tr
		v-else
		:key="key"
		class="dl_row asset"
		:class="{ checked }"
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
				<AssetImage :asset="entry"/>
			</template>
			<span>{{ entryInfo(columnId) }}</span>
		</td>
		<td class="hidden">
			<AssetListOptions :entry="entry"/>
		</td>
	</tr>
</template>

<style scoped>
@import url(../css/data_list_data.css);

</style>

