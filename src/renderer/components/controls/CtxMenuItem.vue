<template>
	<div class="dropdown_item">
		<slot></slot>
	</div>
</template>

<style scoped>
.dropdown_item {
	color: hsl(218deg 14% 36%);
	border-radius: 2px;
	text-decoration: none;
	display: block;
	line-height: 16px;
	font-size: 15px;
	margin: 0 4px;
	padding: 6px 15px 6px 10px;
}
.dropdown_item:hover {
	background: hsl(213deg 92% 56%);
	color: #fff;
	cursor: pointer;
}

html.dark .dropdown_item {
	color: hsl(0deg 0% 82%);
}

</style>
