<script setup lang="ts">
import BaseModal from "./BaseModal.vue";
import Button from "./controls/Button.vue";
import CCTheme from "../models/cc/CCTheme";
import { onMounted, ref } from "vue";
import { type Theme, useThemeList } from "../composables/useThemeList";

const emit = defineEmits<{
	close: []
	themeClick: [string, string]
}>();
const themeList = ref<Theme[]>([]);
const themeModel = ref<CCTheme>();

const BS_ID_TO_IMG_MAP = (bsId:string) => {
	switch (bsId) {
		case "adam":
		case "guy":
		case "man":
			return "a";
		case "eve":
		case "woman":
			return "b";
		case "bob":
		case "heavy_man":
			return "a_american";
		case "heavy_woman":
			return "b_american";
		case "rocky":
		case "muscular_guy":
			return "e";
		case "boy":
			return "c";
		case "girl":
			if (
				themeModel.value &&
				(themeModel.value.id == "business" || themeModel.value.id == "whiteboard")
			) {
				return "d";
			}
			return "b";
	}
};

function transition_beforeEnter(e:Element) {
	const el = e as HTMLDivElement;
	setTimeout(() => {
		el.style.width = el.clientWidth + "px";
		el.style.height = el.clientHeight + "px";
	}, 50);
}
function transition_beforeLeave(e:Element) {
	const el = e as HTMLDivElement;
	el.style.width = el.clientWidth + "px";
	el.style.height = el.clientHeight + "px";
	const contents = el.parentElement as HTMLDivElement;
	contents.style.height = el.clientHeight + "px";
}
function transition_enter(e:Element) {
	const el = e as HTMLDivElement;
	const contents = el.parentElement as HTMLDivElement;
	setTimeout(() => {
		contents.style.height = el.clientHeight + 30 + "px";
	}, 50);
}
function transition_afterEnter(e:Element) {
	const el = e as HTMLDivElement;
	el.style.width = "undefined";
	el.style.height = "";
	el.removeAttribute("style");
	const contents = el.parentElement as HTMLDivElement;
	contents.style.height = "";
	contents.removeAttribute("style");
}

function backBtn_click() {
	themeModel.value = undefined;
}

/**
 * called when a theme is clicked, emits event
 * @param id theme id
 */
async function ccTheme_click(id:string) {
	const theme = new CCTheme(id);
	await theme.load();
	if (Object.keys(theme.bodyShapes).length == 1) {
		emit("themeClick", id, "default");
		return;
	}
	themeModel.value = theme;
}

/**
 * called when a bodyshape is clicked, emits event
 * @param id bodyshape id
 */
function bs_click(id:string) {
	if (!themeModel.value) return;
	const themeId = themeModel.value.id;
	emit("themeClick", themeId, id);
}

onMounted(async () => {
	themeList.value = await useThemeList(true);
});

</script>

<template>
	<div>
		<BaseModal class="theme_container hidden ccts">
			<template #subheading>Create a character</template>
			<template #heading>
				<template v-if="themeModel">Select a body shape</template>
				<template v-else>Select a theme</template>
			</template>

			<Transition
				name="slide-page"
				@before-leave="transition_beforeLeave"
				@before-enter="transition_beforeEnter"
				@enter="transition_enter"
				@after-enter="transition_afterEnter">
				<div v-if="!themeModel" class="page page1">
					<div v-for="theme in themeList"
						class="theme"
						:data-id="theme.id"
						@click="ccTheme_click(theme.cc_theme_id!)">
						<img class="banner" :src="`/img/themes/banners/${theme.id}.webp`" alt=""/>
						<img class="icon" :src="`/img/themes/icons/${theme.id}.webp`" alt=""/>
						{{ theme.name }}
					</div>
				</div>

				<div v-else class="page page2">
					<div v-for="bodyShape in themeModel.bodyShapes"
						class="bs"
						@click="bs_click(bodyShape.id)">
						<img :src="`/img/bodyshapes/${BS_ID_TO_IMG_MAP(bodyShape.id)}.svg`" alt=""/>
					</div>
				</div>
			</Transition>
			
			<template #foot>
				<Button v-if="themeModel" @click="backBtn_click">Back</Button>
				<Button @click="emit('close')">Cancel</Button>
			</template>
		</BaseModal>
	</div>
</template>

<style src="./theme_sel_popup.css"></style>

<style lang="css">
:root {
	--height-anim: cubic-bezier(0.02, 0.71, 0.31, 0.99);
	--page-anim: cubic-bezier(0.1, 0.8, 0.4, 0.97);
	--page-anim-inverse: cubic-bezier(0.6, 0.03, 0.9, 0.2);
}

.modal_container.ccts .modal .contents {
	transition: height .2s var(--height-anim);
	overflow-x: hidden;
	overflow-y: scroll;
	padding: 15px 10px 15px 30px;
}
.modal_container.ccts .modal .contents[style] {
	position: relative;
}

.modal_container.ccts .page {
	margin-bottom: 0;
	width: 100%;
}
.modal_container.ccts .page.page2 {
	display: grid;
    grid-template-columns: repeat(auto-fit, 130px);
	column-gap: 20px;
	row-gap: 15px;
	padding: 15px 0;
	justify-content: center;

}
.modal_container.ccts .page.page2 .bs {
	border: 1px solid hsl(250 9% 26%);
	user-select: none;
	transition: .2s var(--button-anim);
	cursor: pointer;
    border-radius: 6px;
    padding: 30px 0;
	text-align: center;
	height: 200px;
}
.modal_container.ccts .page.page2 .bs img {
	pointer-events: none;
	height: 100%;
}
.modal_container.ccts .page.page2 .bs:hover {
	background: hsl(220 16% 25%);
	border-color: hsl(216 16% 43%);
	transition: none;
}

/**
animations
**/
.page2.slide-page-enter-active {
	animation: page-right .22s var(--page-anim);
}
.page2.slide-page-leave-active {
	position: absolute;
	animation: page-right .22s var(--page-anim-inverse) reverse;
}
.page1.slide-page-leave-active {
	position: absolute;
	animation: page-left .22s var(--page-anim);
}
.page1.slide-page-enter-active {
	animation: page-left .22s var(--page-anim-inverse) reverse;
}

@media (max-width: 700px) {
	.modal_container.ccts .page.page2 .bs {
		height: 200px
	}
}

@media (min-width: 1270px) {
	.modal_container.ccts .page.page2 {
		grid-template-columns: repeat(auto-fit, 170px);
	}
	.modal_container.ccts .page.page2 .bs {
		height: 260px
	}
}

@media (min-width: 1450px) {
	.modal_container.ccts .page.page2 {
		grid-template-columns: repeat(auto-fit, 190px);
	}
	.modal_container.ccts .page.page2 .bs {
		padding: 30px 0;
		height: 270px
	}
}

@keyframes page-right {
	0% {
		transform: translateX(18%);
		opacity: 0;
	}
	100% {
		transform: translateX(0);
		opacity: 1;
	}
}
@keyframes page-left {
	0% {
		transform: translateX(0);
		opacity: 1;
	}
	100% {
		transform: translateX(-18%);
		opacity: 0;
	}
}

</style>
