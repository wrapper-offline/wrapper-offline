<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";

const emit = defineEmits<{
	close: []
}>();
const props = defineProps<{
	pos: {
		x: number,
		y: number
	}
}>();

function close() {
	emit("close");
}

function escPress(e:KeyboardEvent) {
	if (e.key != "Escape") {
		return;
	}
	close();
}

onMounted(() => {
	setTimeout(() => {
		document.addEventListener("click", close);
		document.addEventListener("contextmenu", close, true);
		document.addEventListener("keydown", escPress);
	}, 10);
});
onUnmounted(() => {
	document.removeEventListener("click", close);
	document.removeEventListener("contextmenu", close, true);
	document.removeEventListener("keydown", escPress);
});

</script>

<template>
	<div class="context_menu"  :style="{
		top: pos.y + 'px',
		left: pos.x + 'px'
	}">
		<slot></slot>
	</div>
</template>

<style scoped>
.context_menu {
	background: #fffe;
	border: 1px solid hsl(240 12% 76%);
	box-shadow: 0 2px 6px #0004;
	backdrop-filter: blur(3px);
	border-radius: 4px;
	animation: .15s cubic-bezier(0.13, 0.81, 0.5, 1.01) ctxfadein;
	z-index: 10;
	position: absolute;
	padding: 5px 0;
	width: max-content;
}

html.dark .context_menu {
	background: hsl(250deg 10% 20% / .95);
	border-color: hsl(250deg 11% 30%);
}

@keyframes ctxfadein {
	0% {
		transform: scaleX(0.75) scaleY(0.8) translateY(-15%) translateX(-18%);
		opacity: 0;
	}
	100% {
		transform: none;
		opacity: 1;
	}
}

</style>
