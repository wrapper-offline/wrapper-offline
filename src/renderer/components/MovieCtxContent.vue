<script setup lang="ts">
import type { Movie } from "../interfaces/Movie.ts";
import CtxMenuItem from "./controls/CtxMenuItem.vue";
import CtxMenuSep from "./controls/CtxMenuSep.vue";

const emit = defineEmits<{
	action: [string]
}>();
const props = defineProps<{
	movie: Movie
}>();

</script>

<template>
	<div>
		<CtxMenuItem @click="emit('action', 'play')">Play</CtxMenuItem>
		<CtxMenuItem @click="emit('action', 'edit')">Edit</CtxMenuItem>
		<CtxMenuItem @click="emit('action', 'download')">Download</CtxMenuItem>
		<CtxMenuSep/>
		<CtxMenuItem @click="emit('action', 'delete')">Delete</CtxMenuItem>
		<CtxMenuSep/>
		<CtxMenuItem @click="emit('action', 'properties')">Properties</CtxMenuItem>
	</div>
</template>
