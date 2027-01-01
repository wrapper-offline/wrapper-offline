<script setup lang="ts">
import { apiServer } from "../utils/AppInit";
import CheckboxInput from "./controls/CheckboxInput.vue";
import { Flow, type EntryKey } from "../interfaces/DataList";
import { inject, ref } from "vue";
import type { Movie } from "../interfaces/Movie";
import MovieListOptions from "./MovieListOptions.vue";

const emit = defineEmits<{
	action: [string]
	select: []
}>();
const props = defineProps<{
	checked: boolean
	entry: Movie
}>();
defineExpose({ id:props.entry.id });

const columns = inject<EntryKey<Movie>[]>("columnKeys", []);
const { flow } = inject("flow", { flow:ref(Flow.List) });

/**
 * returns a fixed date string for a movie
 * @param entry movie object
 */
function entryInfo(key:EntryKey<Movie>) {
	switch (key) {
		case "index": {
			return "0";
		}
		case "date": {
			const date = new Date(props.entry[key]);
			const now = new Date();
			const todayMatch = date.getDate() == now.getDate();
			const yestMatch = date.getDate() == (now.getDate() - 1);
			if (
				(todayMatch || yestMatch) &&
				date.getMonth() == now.getMonth() &&
				date.getFullYear() == now.getFullYear()
			) {
				const start = todayMatch ? "Today at " : "Yesterday at ";
				return start + date.toLocaleTimeString(undefined, {
					timeStyle: "short"
				});
			}
			return date.toLocaleDateString() + " at " + date.toLocaleTimeString(undefined, {
				timeStyle: "short",
			})
		}
		default: return props.entry[key];
	}
}
</script>

<template>
	<div
		v-if="flow == Flow.Grid"
		class="dl_cell movie"
		:class="{ checked }"
		draggable="true">
			<div class="img_row">
				<img
					:src="`${apiServer}/file/movie/thumb/${entry.id}`"
					alt="thumbnail"/>
				<span class="duration">{{ entry.duration }}</span>
				<div class="actions hidden">
					<MovieListOptions :entry="entry" @entry-delete="emit('action', 'delete')"/>
				</div>
			</div>
			<div class="text_row">
				<span :title="entry.title" v-html="entry.title"></span>
				<span>{{ entryInfo('date') }}</span>
			</div>
	</div>

	<tr
		v-else
		class="dl_row movie"
		:class="{ checked }"
		draggable="true">
		<td class="hidden">
			<CheckboxInput
				v-bind:model-value="checked"
				@update:model-value="emit('select')"
				@dblclick.stop
				@click.stop/>
		</td>
		<td v-for="columnId in columns" :class="{ title:columnId == 'title' }">
			<img
				v-if="columnId == 'title'"
				:src="`${apiServer}/file/movie/thumb/${entry.id}`"
				alt="thumbnail"/>
			<span :title="entryInfo(columnId)" v-html="entryInfo(columnId)"></span>
		</td>
		<td class="actions hidden" @click.stop>
			<MovieListOptions :entry="entry" @action="emit('action', $event)"/>
		</td>
	</tr>
</template>

<style scoped>
@import url(../css/data_list_data.css);

.dl_row.movie td.title img {
	width: initial;
}

</style>
