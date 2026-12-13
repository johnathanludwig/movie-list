<script lang="ts">
	import { movieDrag } from './movie-drag';
	import type { MovieDragSource } from './drag-data';

	let { imdbId, source, rank }: {
		imdbId: string;
		source: MovieDragSource;
		rank?: number;
	} = $props();
</script>

<div
	aria-hidden="true"
	class="flex w-11 shrink-0 cursor-grab touch-none flex-col items-center justify-center self-stretch rounded-lg text-slate-500 select-none hover:bg-indigo-100 hover:text-indigo-700 active:cursor-grabbing active:bg-indigo-100"
	{@attach movieDrag(imdbId, source)}
>
	{#if rank && rank <= 10}
		<span class="text-sm font-semibold">{rank}.</span>
	{:else if rank && rank <= 13}
		<span>🐴</span>
	{/if}
	<svg width="22" height="26" viewBox="0 0 22 26" fill="currentColor">
		{#each [5, 13, 21] as y (y)}
			<circle cx="7" cy={y} r="2" />
			<circle cx="15" cy={y} r="2" />
		{/each}
	</svg>
</div>
