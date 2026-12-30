<script setup lang="ts">
import type { Asset } from "../interfaces/Asset";
import CtxMenuItem from "./controls/CtxMenuItem.vue";
import CtxMenuSep from "./controls/CtxMenuSep.vue";

const emit = defineEmits<{
	delete: []
	properties: []
}>();
const props = defineProps<{
	asset: Asset
}>();

</script>

<template>
	<div>
		<CtxMenuItem @click="emit('delete')">Delete</CtxMenuItem>
		<CtxMenuSep/>
		<CtxMenuItem @click="emit('properties')">Properties</CtxMenuItem>
	</div>
</template>
