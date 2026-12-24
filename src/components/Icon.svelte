<script lang="ts">
	let {
		name,
		size = 22,
		strokeWidth = 2
	}: { name: string; size?: number; strokeWidth?: number } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={strokeWidth}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if name === 'home'}
		<path d="M3 10.5 12 3l9 7.5" />
		<path d="M5 9.5V21h14V9.5" />
		<path d="M9.5 21v-6h5v6" />
	{:else if name === 'dumbbell'}
		<path d="M6.5 7v10M17.5 7v10" />
		<path d="M3.5 9v6M20.5 9v6" />
		<path d="M6.5 12h11" />
	{:else if name === 'grid'}
		<rect x="3" y="3" width="7" height="7" rx="1.5" />
		<rect x="14" y="3" width="7" height="7" rx="1.5" />
		<rect x="3" y="14" width="7" height="7" rx="1.5" />
		<rect x="14" y="14" width="7" height="7" rx="1.5" />
	{:else if name === 'user'}
		<circle cx="12" cy="8" r="4" />
		<path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5" />
	{:else if name === 'search'}
		<circle cx="11" cy="11" r="7" />
		<path d="m20 20-3.2-3.2" />
	{:else if name === 'clock'}
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3 2" />
	{:else if name === 'flame'}
		<path d="M12 3c1 3-1.5 4.5-1.5 7A3.5 3.5 0 0 0 14 13.5c1.5 0 2-1 2-2 1.5 1.5 2 3 2 4.5a6 6 0 0 1-12 0c0-3 2-5 3-7 1.5 1 2 2 2 3" />
	{:else if name === 'chevron-right'}
		<path d="m9 6 6 6-6 6" />
	{:else if name === 'bell'}
		<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
		<path d="M13.7 21a2 2 0 0 1-3.4 0" />
	{:else if name === 'arrow-left'}
		<path d="M19 12H5" />
		<path d="m12 19-7-7 7-7" />
	{:else if name === 'play'}
		<path d="m7 5 12 7-12 7V5Z" />
	{:else if name === 'plus'}
		<path d="M12 5v14M5 12h14" />
	{:else if name === 'minus'}
		<path d="M5 12h14" />
	{:else if name === 'check'}
		<path d="m5 13 4 4L19 7" />
	{:else if name === 'layers'}
		<path d="m12 2 9 5-9 5-9-5 9-5Z" />
		<path d="m3 12 9 5 9-5" />
		<path d="m3 17 9 5 9-5" />
	{:else if name === 'sparkles'}
		<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
		<path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
	{:else if name === 'x'}
		<path d="M6 6l12 12M18 6 6 18" />
	{:else if name === 'copy'}
		<rect x="9" y="9" width="11" height="11" rx="2" />
		<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
	{:else if name === 'printer'}
		<path d="M7 8V3h10v5" />
		<rect x="4" y="8" width="16" height="8" rx="2" />
		<path d="M7 13h10v8H7z" />
	{/if}
</svg>
